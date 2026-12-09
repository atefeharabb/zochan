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

CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_quote_status ON quote_requests(status);
CREATE INDEX IF NOT EXISTS idx_quote_created ON quote_requests(created_at);
SQL);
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
