<?php
/**
 * JSON endpoint used by the visual editor (admin/editor.php).
 *
 * The editor shows the real site in a frame, so every save returns JSON and
 * the page updates without a reload.
 */
declare(strict_types=1);

require_once __DIR__ . '/../inc/backend.php';

zc_session_start();

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function zc_json(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

$user = zc_user();
if ($user === null) {
    zc_json(['ok' => false, 'error' => 'برای ذخیره باید وارد پنل شوید.'], 401);
}
if (!in_array($user['role'], ['admin', 'manager', 'editor'], true)) {
    zc_json(['ok' => false, 'error' => 'نقش شما اجازهٔ ویرایش ندارد.'], 403);
}
if (!zc_csrf_ok()) {
    zc_json(['ok' => false, 'error' => 'درخواست نامعتبر است. صفحه را دوباره باز کنید.'], 419);
}

try {
    $pdo = zc_db();
} catch (Throwable $error) {
    zc_json(['ok' => false, 'error' => 'دیتابیس باز نشد.'], 500);
}

$action = (string) ($_POST['action'] ?? '');
$page = (string) ($_POST['page'] ?? '');
$scope = ($_POST['scope'] ?? 'page') === 'all' ? 'all' : 'page';
$original = trim((string) ($_POST['original'] ?? ''));

if (zc_page_source($page) === null) {
    zc_json(['ok' => false, 'error' => 'صفحه پیدا نشد.'], 404);
}

$lang = substr($page, 0, 2);
$target = $scope === 'all' ? '*' . $lang : $page;

/** Write one value, or delete the row when the value equals the built-in one. */
function zc_store(PDO $pdo, string $page, string $kind, string $original, string $value, int $hidden): void
{
    $pdo->prepare('DELETE FROM site_content WHERE page = ? AND kind = ? AND original = ?')
        ->execute([$page, $kind, $original]);
    $pdo->prepare(
        "INSERT INTO site_content (page, kind, original, value, hidden, updated_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))"
    )->execute([$page, $kind, $original, $value, $hidden]);
}

/** Save an uploaded picture and return its public path. */
function zc_store_image(?array $file): array
{
    if (!$file || (int) $file['error'] !== UPLOAD_ERR_OK) {
        return ['', 'عکس انتخاب نشده یا آپلود نشد.'];
    }
    if ((int) $file['size'] > ZC_MAX_UPLOAD) {
        return ['', 'حجم عکس باید کمتر از ۱۰ مگابایت باشد.'];
    }
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
    $mime = (string) (function_exists('mime_content_type') ? mime_content_type($file['tmp_name']) : ($file['type'] ?? ''));
    if (!isset($allowed[$mime])) {
        return ['', 'فقط عکس JPG، PNG، WEBP یا GIF مجاز است.'];
    }
    $dir = zc_site_root() . '/media/uploads';
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
        return ['', 'پوشهٔ media/uploads ساخته نشد. دسترسی پوشهٔ media را 755 کنید.'];
    }
    $name = bin2hex(random_bytes(12)) . '.' . $allowed[$mime];
    if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name)) {
        return ['', 'عکس ذخیره نشد. دسترسی پوشهٔ media/uploads را بررسی کنید.'];
    }
    return ['/media/uploads/' . $name, ''];
}

if ($action === 'text') {
    if ($original === '') {
        zc_json(['ok' => false, 'error' => 'متن اصلی مشخص نیست.'], 422);
    }
    $value = trim(mb_substr((string) ($_POST['value'] ?? ''), 0, 5000));
    $hidden = (int) ($_POST['hidden'] ?? 0) === 1 || $value === '' ? 1 : 0;
    if ($hidden === 1 && $value === '') {
        $value = '';
    } elseif ($hidden === 0 && $value === $original) {
        // Back to the built-in text.
        $pdo->prepare('DELETE FROM site_content WHERE page = ? AND kind = ? AND original = ?')
            ->execute([$target, 'text', $original]);
        zc_audit((int) $user['id'], 'content_reset', 'site_content', 0);
        zc_json(['ok' => true, 'value' => $original, 'hidden' => 0]);
    }
    zc_store($pdo, $target, 'text', $original, $value, $hidden);
    zc_audit((int) $user['id'], 'content_save', 'site_content', 0);
    zc_json(['ok' => true, 'value' => $value, 'hidden' => $hidden]);
}

if ($action === 'image') {
    if ($original === '') {
        zc_json(['ok' => false, 'error' => 'عکس اصلی مشخص نیست.'], 422);
    }
    [$src, $problem] = zc_store_image($_FILES['image'] ?? null);
    if ($problem !== '') {
        zc_json(['ok' => false, 'error' => $problem], 422);
    }
    zc_store($pdo, $target, 'image', $original, $src, 0);
    zc_audit((int) $user['id'], 'content_image', 'site_content', 0);
    zc_json(['ok' => true, 'src' => $src]);
}

if ($action === 'image_hidden') {
    if ($original === '') {
        zc_json(['ok' => false, 'error' => 'عکس اصلی مشخص نیست.'], 422);
    }
    $hidden = (int) ($_POST['hidden'] ?? 0) === 1 ? 1 : 0;
    $row = $pdo->prepare('SELECT value FROM site_content WHERE page = ? AND kind = ? AND original = ?');
    $row->execute([$target, 'image', $original]);
    $current = $row->fetchColumn();
    if ($hidden === 0 && ($current === false || trim((string) $current) === '')) {
        $pdo->prepare('DELETE FROM site_content WHERE page = ? AND kind = ? AND original = ?')
            ->execute([$target, 'image', $original]);
    } else {
        zc_store($pdo, $target, 'image', $original, $current === false ? $original : (string) $current, $hidden);
    }
    zc_audit((int) $user['id'], 'content_image_hide', 'site_content', 0);
    zc_json(['ok' => true, 'hidden' => $hidden]);
}

if ($action === 'reset') {
    $kind = ($_POST['kind'] ?? 'text') === 'image' ? 'image' : 'text';
    if ($original === '') {
        zc_json(['ok' => false, 'error' => 'مورد انتخابی مشخص نیست.'], 422);
    }
    $pdo->prepare('DELETE FROM site_content WHERE page = ? AND kind = ? AND original = ?')
        ->execute([$target, $kind, $original]);
    zc_audit((int) $user['id'], 'content_reset', 'site_content', 0);
    zc_json(['ok' => true]);
}

if ($action === 'page_reset') {
    $pdo->prepare("DELETE FROM site_content WHERE page = ? AND kind IN ('text', 'image')")->execute([$page]);
    zc_audit((int) $user['id'], 'content_reset_page', 'site_content', 0);
    zc_json(['ok' => true]);
}

if ($action === 'block_add') {
    $kind = ($_POST['kind'] ?? 'text') === 'image' ? 'block_image' : 'block';
    $value = trim(mb_substr((string) ($_POST['text'] ?? ''), 0, 5000));
    if ($kind === 'block_image') {
        [$value, $problem] = zc_store_image($_FILES['image'] ?? null);
        if ($problem !== '') {
            zc_json(['ok' => false, 'error' => $problem], 422);
        }
    } elseif ($value === '') {
        zc_json(['ok' => false, 'error' => 'متن خالی است.'], 422);
    }
    $pdo->prepare('INSERT INTO site_content (page, kind, original, value, hidden) VALUES (?, ?, ?, ?, 0)')
        ->execute([$page, $kind, bin2hex(random_bytes(8)), $value]);
    zc_audit((int) $user['id'], 'content_block_add', 'site_content', 0);
    zc_json(['ok' => true, 'id' => (int) $pdo->lastInsertId()]);
}

if ($action === 'block_save') {
    $id = (int) ($_POST['id'] ?? 0);
    $value = trim(mb_substr((string) ($_POST['text'] ?? ''), 0, 5000));
    if ($id < 1 || $value === '') {
        zc_json(['ok' => false, 'error' => 'متن خالی است.'], 422);
    }
    $pdo->prepare("UPDATE site_content SET value = ?, updated_at = datetime('now') WHERE id = ? AND kind = 'block' AND page = ?")
        ->execute([$value, $id, $page]);
    zc_audit((int) $user['id'], 'content_block_save', 'site_content', $id);
    zc_json(['ok' => true]);
}

if ($action === 'block_delete') {
    $id = (int) ($_POST['id'] ?? 0);
    $pdo->prepare("DELETE FROM site_content WHERE id = ? AND kind IN ('block', 'block_image') AND page = ?")
        ->execute([$id, $page]);
    zc_audit((int) $user['id'], 'content_block_delete', 'site_content', $id);
    zc_json(['ok' => true]);
}

zc_json(['ok' => false, 'error' => 'درخواست ناشناخته است.'], 404);
