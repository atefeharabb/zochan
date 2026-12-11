<?php
/**
 * Zouchan Copper Industries — shared backend for plain cPanel hosting.
 *
 * No Node.js, no terminal, no manual database setup:
 *   - the SQLite database and all tables are created on the first request;
 *   - the first administrator is created on the first visit to /admin/.
 *
 * Required PHP extensions: pdo_sqlite (standard on cPanel).
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === realpath(__FILE__)) {
    http_response_code(403);
    exit('Forbidden');
}

// Some cPanel servers ship PHP without mbstring. Keep the site working there.
if (!function_exists('mb_strlen')) {
    function mb_strlen(string $value, ?string $encoding = null): int
    {
        $count = preg_match_all('/./us', $value);
        return $count === false ? strlen($value) : $count;
    }
}
if (!function_exists('mb_substr')) {
    function mb_substr(string $value, int $start, ?int $length = null, ?string $encoding = null): string
    {
        $chars = preg_split('//u', $value, -1, PREG_SPLIT_NO_EMPTY);
        if ($chars === false) {
            return $length === null ? substr($value, $start) : substr($value, $start, $length);
        }
        $slice = $length === null ? array_slice($chars, $start) : array_slice($chars, $start, $length);
        return implode('', $slice);
    }
}
if (!function_exists('mb_strtolower')) {
    function mb_strtolower(string $value, ?string $encoding = null): string
    {
        return strtolower($value);
    }
}

const ZC_DB_FILE = __DIR__ . '/../data/zouchan.sqlite';
const ZC_MAX_UPLOAD = 10 * 1024 * 1024; // 10 MB per file
const ZC_MAX_UPLOADS = 3;

function zc_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dir = dirname(ZC_DB_FILE);
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
        throw new RuntimeException('Cannot create the data folder.');
    }

    $pdo = new PDO('sqlite:' . ZC_DB_FILE, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL');
    $pdo->exec('PRAGMA foreign_keys = ON');

    zc_ensure_schema($pdo);

    return $pdo;
}

/** Creates every table on first run. Safe to call on every request. */
function zc_ensure_schema(PDO $pdo): void
{
    $pdo->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL DEFAULT 'contact',
  name TEXT NOT NULL,
  company TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  country TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'new',
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quote_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tracking_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'new',
  locale TEXT NOT NULL DEFAULT 'en',
  full_name TEXT NOT NULL,
  company TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  country TEXT NOT NULL,
  product_name TEXT,
  alloy_grade TEXT,
  shape TEXT,
  diameter TEXT,
  length TEXT,
  quantity TEXT,
  unit TEXT,
  requirements TEXT,
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quote_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quote_id INTEGER NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS site_content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page TEXT NOT NULL,
  kind TEXT NOT NULL,
  original TEXT NOT NULL,
  value TEXT NOT NULL DEFAULT '',
  hidden INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(page, kind, original)
);

CREATE INDEX IF NOT EXISTS idx_content_page ON site_content(page);
CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_quote_status ON quote_requests(status);
CREATE INDEX IF NOT EXISTS idx_quote_created ON quote_requests(created_at);
SQL);
}

/** Root folder of the published site (out/ on the host). */
function zc_site_root(): string
{
    return dirname(__DIR__);
}

/** Every editable page: fa/index.html, en/products/index.html, … */
function zc_site_pages(): array
{
    $root = zc_site_root();
    $pages = [];
    foreach (['fa', 'en', 'tr'] as $locale) {
        $base = $root . '/' . $locale;
        if (!is_dir($base)) {
            continue;
        }
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($base, FilesystemIterator::SKIP_DOTS)
        );
        foreach ($iterator as $file) {
            if (!$file->isFile() || $file->getFilename() !== 'index.html') {
                continue;
            }
            $relative = str_replace('\\', '/', substr($file->getPathname(), strlen($root) + 1));
            if (str_contains($relative, '/_next/')) {
                continue;
            }
            $pages[$locale][] = $relative;
        }
    }
    foreach ($pages as $locale => $list) {
        sort($list);
        $pages[$locale] = $list;
    }
    return $pages;
}

function zc_site_page_path(string $page): ?string
{
    if (!preg_match('#^(fa|en|tr)/([a-z0-9\-/]*)?index\.html$#i', $page)) {
        return null;
    }
    $file = zc_site_root() . '/' . $page;
    return is_file($file) ? $file : null;
}

/** "*fa" means every page of one language: the shared header and footer. */
function zc_is_global_page(string $page): bool
{
    return (bool) preg_match('#^\*(fa|en|tr)$#', $page);
}

/** HTML file behind a page key. A shared key reads the home page of the language. */
function zc_page_source(string $page): ?string
{
    if (zc_is_global_page($page)) {
        $file = zc_site_root() . '/' . substr($page, 1) . '/index.html';
        return is_file($file) ? $file : null;
    }
    return zc_site_page_path($page);
}

/** Human name for a page, e.g. "fa/news/index.html" becomes "اخبار". */
function zc_page_label(string $page): string
{
    $names = [
        'index.html' => 'صفحهٔ اصلی',
        'about' => 'درباره ما', 'products' => 'محصولات', 'quality' => 'کیفیت', 'technology' => 'تکنولوژی',
        'industries' => 'صنایع', 'news' => 'اخبار', 'contact' => 'تماس', 'gallery' => 'گالری',
        'quote' => 'استعلام قیمت', 'faq' => 'سوالات متداول', 'careers' => 'فرصت‌های شغلی',
        'cooperation' => 'همکاری', 'exhibitions' => 'نمایشگاه‌ها', 'legal' => 'قوانین', 'settings' => 'تنظیمات',
    ];
    $inner = trim(str_replace(['index.html', '/index.html'], '', $page), '/');
    $segments = array_values(array_filter(explode('/', $inner), static fn (string $part): bool => $part !== ''));
    array_shift($segments);
    if (!$segments) {
        return $names['index.html'];
    }
    $parts = array_map(static fn (string $slug): string => $names[$slug] ?? $slug, $segments);
    return implode(' ← ', $parts);
}

/**
 * Texts and pictures that repeat on every page of a language, such as the
 * navigation, the footer and the logo. Editing one of them changes the whole
 * site without touching each page.
 */
function zc_shared_items(string $locale): array
{
    $pages = zc_site_pages()[$locale] ?? [];
    $texts = [];
    $images = [];
    $total = 0;

    foreach ($pages as $page) {
        $file = zc_site_root() . '/' . $page;
        if (!is_file($file)) {
            continue;
        }
        $items = zc_page_items($file);
        $total++;

        $pageTexts = [];
        foreach ($items['texts'] as $item) {
            $pageTexts[$item['key']] = $item;
        }
        $texts = $total === 1 ? $pageTexts : array_intersect_key($texts, $pageTexts);

        $pageImages = [];
        foreach ($items['images'] as $item) {
            $pageImages[$item['key']] = $item;
        }
        $images = $total === 1 ? $pageImages : array_intersect_key($images, $pageImages);
    }

    foreach ($texts as $key => $item) {
        $texts[$key]['count'] = $total;
    }
    foreach ($images as $key => $item) {
        $images[$key]['count'] = $total;
    }

    return ['title' => $locale, 'texts' => array_values($texts), 'images' => array_values($images)];
}

/**
 * Reads one page and returns the editable pieces: every text block and every
 * image. The values come from the published HTML, so the panel always shows
 * what the visitor sees.
 */
function zc_page_items(string $file): array
{
    $html = (string) @file_get_contents($file);
    if ($html === '') {
        return ['title' => '', 'texts' => [], 'images' => []];
    }

    $doc = new DOMDocument();
    $previous = libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="utf-8" ?>' . $html);
    libxml_clear_errors();
    libxml_use_internal_errors($previous);

    $xpath = new DOMXPath($doc);
    $titleNode = $xpath->query('//title')->item(0);
    $title = $titleNode ? trim($titleNode->nodeValue) : '';

    $texts = [];
    foreach ($xpath->query('//body//text()') as $node) {
        $parent = $node->parentNode?->nodeName ?? '';
        if (in_array(strtolower($parent), ['script', 'style', 'noscript', 'template'], true)) {
            continue;
        }
        $text = trim((string) preg_replace('/\s+/u', ' ', $node->nodeValue));
        if ($text === '') {
            continue;
        }
        if (!preg_match('/[\p{L}\p{N}]/u', $text)) {
            continue;
        }
        $key = zc_content_key($text);
        if (isset($texts[$key])) {
            $texts[$key]['count']++;
            continue;
        }
        $texts[$key] = ['key' => $key, 'text' => $text, 'count' => 1];
    }

    $images = [];
    foreach ($xpath->query('//img[@src]') as $img) {
        $src = trim((string) $img->getAttribute('src'));
        if ($src === '' || str_starts_with($src, 'data:')) {
            continue;
        }
        $alt = trim((string) $img->getAttribute('alt'));
        $key = zc_content_key($src);
        if (isset($images[$key])) {
            $images[$key]['count']++;
            continue;
        }
        $images[$key] = ['key' => $key, 'src' => $src, 'alt' => $alt, 'count' => 1];
    }

    return [
        'title' => $title,
        'texts' => array_values($texts),
        'images' => array_values($images),
    ];
}

/** Stable short key for a piece of content. */
function zc_content_key(string $value): string
{
    return substr(hash('sha256', $value), 0, 32);
}

/** Saved overrides for one page, keyed by content key. */
function zc_content_state(PDO $pdo, string $page): array
{
    $state = [];
    $stmt = $pdo->prepare('SELECT kind, original, value, hidden FROM site_content WHERE page = ?');
    $stmt->execute([$page]);
    foreach ($stmt->fetchAll() as $row) {
        $state[$row['kind'] . ':' . $row['original']] = $row;
    }
    return $state;
}

function zc_client_ip(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    return is_string($ip) ? substr($ip, 0, 60) : '';
}

/** Simple fixed-window rate limit. Returns false when the caller is over the limit. */
function zc_rate_limit(string $action, int $max, int $windowSeconds): bool
{
    try {
        $pdo = zc_db();
        $bucket = $action . ':' . zc_client_ip();
        $now = time();
        $row = $pdo->prepare('SELECT hits, window_start FROM rate_limits WHERE bucket = ?');
        $row->execute([$bucket]);
        $current = $row->fetch();

        if (!$current || ($now - (int) $current['window_start']) > $windowSeconds) {
            $pdo->prepare('INSERT INTO rate_limits (bucket, hits, window_start) VALUES (?, 1, ?)
                           ON CONFLICT(bucket) DO UPDATE SET hits = 1, window_start = excluded.window_start')
                ->execute([$bucket, $now]);
            return true;
        }

        if ((int) $current['hits'] >= $max) {
            return false;
        }

        $pdo->prepare('UPDATE rate_limits SET hits = hits + 1 WHERE bucket = ?')->execute([$bucket]);
        return true;
    } catch (Throwable $error) {
        // Never block a real customer because of the limiter.
        return true;
    }
}

function zc_clean(?string $value, int $max): string
{
    $value = trim((string) $value);
    $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? '';
    return mb_substr($value, 0, $max);
}

function zc_valid_email(string $email): bool
{
    return (bool) filter_var($email, FILTER_VALIDATE_EMAIL);
}

function zc_is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    return ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

function zc_session_start(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => zc_is_https(),
    ]);
    session_start();
}

function zc_csrf_token(): string
{
    zc_session_start();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(24));
    }
    return $_SESSION['csrf'];
}

function zc_csrf_ok(): bool
{
    zc_session_start();
    $token = $_POST['csrf'] ?? '';
    return is_string($token) && !empty($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $token);
}

function zc_user(): ?array
{
    zc_session_start();
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    try {
        $stmt = zc_db()->prepare('SELECT id, email, name, role, is_active FROM users WHERE id = ?');
        $stmt->execute([(int) $_SESSION['user_id']]);
        $user = $stmt->fetch();
        if (!$user || (int) $user['is_active'] !== 1) {
            return null;
        }
        return $user;
    } catch (Throwable $error) {
        return null;
    }
}

function zc_audit(?int $userId, string $action, string $entity, ?int $entityId = null): void
{
    try {
        zc_db()->prepare('INSERT INTO audit_log (user_id, action, entity, entity_id) VALUES (?, ?, ?, ?)')
            ->execute([$userId, $action, $entity, $entityId]);
    } catch (Throwable $error) {
        // Audit is best effort.
    }
}

function zc_e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Password rules used by both the PHP panel and the Next.js panel. */
function zc_password_problems(string $password): array
{
    $problems = [];
    if (mb_strlen($password) < 12) {
        $problems[] = 'رمز عبور باید حداقل ۱۲ کاراکتر باشد.';
    }
    if (!preg_match('/[a-z]/', $password)) {
        $problems[] = 'رمز عبور باید حرف کوچک انگلیسی داشته باشد.';
    }
    if (!preg_match('/[A-Z]/', $password)) {
        $problems[] = 'رمز عبور باید حرف بزرگ انگلیسی داشته باشد.';
    }
    if (!preg_match('/\d/', $password)) {
        $problems[] = 'رمز عبور باید عدد داشته باشد.';
    }
    if (!preg_match('/[^A-Za-z0-9]/', $password)) {
        $problems[] = 'رمز عبور باید علامت داشته باشد (مثل ! یا @ یا #).';
    }
    return $problems;
}

function zc_tracking_code(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = '';
    for ($i = 0; $i < 8; $i++) {
        $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    }
    return 'ZC-' . $code;
}
