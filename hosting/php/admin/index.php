<?php
/**
 * Zouchan Copper Industries — admin panel for plain cPanel hosting.
 *
 * Open /admin/ after uploading. The first visit shows the "create the first
 * administrator" form; after that the same page is the login screen.
 */
declare(strict_types=1);

require_once __DIR__ . '/../inc/backend.php';

zc_session_start();

$roles = [
    'admin' => 'مدیر کل',
    'manager' => 'مدیر بازرگانی',
    'editor' => 'کارشناس محتوا',
    'viewer' => 'فقط مشاهده',
];

$messageStatuses = [
    'new' => 'جدید',
    'read' => 'خوانده‌شده',
    'replied' => 'پاسخ داده‌شده',
    'archived' => 'بایگانی',
];

$quoteStatuses = [
    'new' => 'جدید',
    'reviewing' => 'در بررسی',
    'quoted' => 'قیمت ارسال شد',
    'negotiating' => 'در مذاکره',
    'approved' => 'تأییدشده',
    'rejected' => 'رد شده',
    'completed' => 'پایان‌یافته',
];

$notice = '';
$errorText = '';

try {
    $pdo = zc_db();
} catch (Throwable $error) {
    http_response_code(500);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8">';
    echo '<title>خطا</title><body style="font-family:sans-serif;padding:2rem;line-height:2">';
    echo '<h1>دیتابیس باز نشد</h1>';
    echo '<p>افزونه <code>pdo_sqlite</code> در PHP فعال نیست یا پوشهٔ <code>data</code> قابل نوشتن نیست.</p>';
    echo '<p>در cPanel → «Select PHP Version» → «Extensions» گزینهٔ <code>pdo_sqlite</code> و <code>sqlite3</code> را فعال کنید،';
    echo ' و سطح دسترسی پوشهٔ <code>data</code> را 755 بگذارید.</p>';
    echo '</body></html>';
    exit;
}

$userCount = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
$user = zc_user();
$action = (string) ($_POST['action'] ?? '');
$view = (string) ($_GET['view'] ?? 'dashboard');

/* ------------------------------------------------------------------ actions */

if ($action === 'setup') {
    if ($userCount > 0) {
        $errorText = 'مدیر قبلاً ساخته شده است. وارد شوید.';
    } elseif (!zc_csrf_ok()) {
        $errorText = 'درخواست نامعتبر است. صفحه را دوباره باز کنید.';
    } else {
        $name = zc_clean($_POST['name'] ?? '', 120);
        $email = mb_strtolower(zc_clean($_POST['email'] ?? '', 200));
        $password = (string) ($_POST['password'] ?? '');
        $confirm = (string) ($_POST['password_confirm'] ?? '');

        $problems = zc_password_problems($password);
        if (mb_strlen($name) < 2) {
            array_unshift($problems, 'نام را کامل بنویسید.');
        }
        if (!zc_valid_email($email)) {
            array_unshift($problems, 'ایمیل معتبر نیست.');
        }
        if ($password !== $confirm) {
            $problems[] = 'دو رمز عبور یکسان نیستند.';
        }

        if ($problems) {
            $errorText = implode(' ', $problems);
        } else {
            $pdo->prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)')
                ->execute([$email, $name, password_hash($password, PASSWORD_DEFAULT), 'admin']);
            $_SESSION['user_id'] = (int) $pdo->lastInsertId();
            zc_audit($_SESSION['user_id'], 'setup', 'user', $_SESSION['user_id']);
            header('Location: index.php?view=dashboard');
            exit;
        }
    }
}

if ($action === 'login') {
    if (!zc_csrf_ok()) {
        $errorText = 'درخواست نامعتبر است. صفحه را دوباره باز کنید.';
    } elseif (!zc_rate_limit('login', 10, 900)) {
        $errorText = 'تلاش‌های ناموفق زیاد بود. ۱۵ دقیقه بعد دوباره امتحان کنید.';
    } else {
        $email = mb_strtolower(zc_clean($_POST['email'] ?? '', 200));
        $password = (string) ($_POST['password'] ?? '');
        $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? AND is_active = 1');
        $stmt->execute([$email]);
        $row = $stmt->fetch();

        if ($row && password_verify($password, $row['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $row['id'];
            $pdo->prepare('UPDATE users SET last_login_at = datetime(\'now\') WHERE id = ?')->execute([$row['id']]);
            zc_audit((int) $row['id'], 'login', 'user', (int) $row['id']);
            header('Location: index.php?view=dashboard');
            exit;
        }
        $errorText = 'ایمیل یا رمز عبور درست نیست.';
    }
}

if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    header('Location: index.php');
    exit;
}

function zc_require_login(): void
{
    header('Location: index.php');
    exit;
}

function zc_can_write(?array $user): bool
{
    return $user !== null && in_array($user['role'], ['admin', 'manager', 'editor'], true);
}

if ($user && in_array($action, ['message_status', 'quote_status', 'user_create', 'user_toggle', 'message_bulk', 'message_delete', 'content_save', 'content_image', 'content_image_hide', 'content_block_add', 'content_block_save', 'content_block_delete', 'content_reset', 'content_reset_page'], true)) {
    if (!zc_csrf_ok()) {
        $errorText = 'درخواست نامعتبر است.';
    } elseif ($action === 'message_status' && $user['role'] !== 'viewer') {
        $status = (string) ($_POST['status'] ?? '');
        if (isset($messageStatuses[$status])) {
            $id = (int) ($_POST['id'] ?? 0);
            $pdo->prepare('UPDATE contact_messages SET status = ? WHERE id = ?')->execute([$status, $id]);
            zc_audit((int) $user['id'], 'message_status', 'contact_message', $id);
            $notice = 'وضعیت پیام ذخیره شد.';
        }
    } elseif ($action === 'message_bulk' && $user['role'] !== 'viewer') {
        $ids = array_values(array_unique(array_filter(
            array_map('intval', (array) ($_POST['ids'] ?? [])),
            static fn (int $value): bool => $value > 0
        )));
        $op = (string) ($_POST['op'] ?? '');
        if (!$ids) {
            $errorText = 'هیچ پیامی انتخاب نشده است.';
        } else {
            $marks = implode(',', array_fill(0, count($ids), '?'));
            if ($op === 'delete') {
                $pdo->prepare("DELETE FROM contact_messages WHERE id IN ($marks)")->execute($ids);
                zc_audit((int) $user['id'], 'message_bulk_delete', 'contact_message', 0);
                $notice = count($ids) . ' پیام پاک شد.';
            } elseif (isset($messageStatuses[$op])) {
                $pdo->prepare("UPDATE contact_messages SET status = ? WHERE id IN ($marks)")
                    ->execute(array_merge([$op], $ids));
                zc_audit((int) $user['id'], 'message_bulk_status', 'contact_message', 0);
                $notice = 'وضعیت ' . count($ids) . ' پیام به «' . $messageStatuses[$op] . '» تغییر کرد.';
            } else {
                $errorText = 'عملیات نامعتبر است.';
            }
        }
        $view = 'messages';
    } elseif ($action === 'message_delete' && $user['role'] !== 'viewer') {
        $id = (int) ($_POST['id'] ?? 0);
        if ($id > 0) {
            $pdo->prepare('DELETE FROM contact_messages WHERE id = ?')->execute([$id]);
            zc_audit((int) $user['id'], 'message_delete', 'contact_message', $id);
            $notice = 'پیام پاک شد.';
        }
        $view = 'messages';
    } elseif ($action === 'quote_status' && $user['role'] !== 'viewer') {
        $status = (string) ($_POST['status'] ?? '');
        if (isset($quoteStatuses[$status])) {
            $id = (int) ($_POST['id'] ?? 0);
            $pdo->prepare('UPDATE quote_requests SET status = ? WHERE id = ?')->execute([$status, $id]);
            zc_audit((int) $user['id'], 'quote_status', 'quote_request', $id);
            $notice = 'وضعیت استعلام ذخیره شد.';
        }
    } elseif ($action === 'user_create' && $user['role'] === 'admin') {
        $name = zc_clean($_POST['name'] ?? '', 120);
        $email = mb_strtolower(zc_clean($_POST['email'] ?? '', 200));
        $password = (string) ($_POST['password'] ?? '');
        $role = (string) ($_POST['role'] ?? 'viewer');

        $problems = zc_password_problems($password);
        if (mb_strlen($name) < 2) {
            array_unshift($problems, 'نام را کامل بنویسید.');
        }
        if (!zc_valid_email($email)) {
            array_unshift($problems, 'ایمیل معتبر نیست.');
        }
        if (!isset($roles[$role])) {
            $problems[] = 'نقش نامعتبر است.';
        }
        $exists = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $exists->execute([$email]);
        if ($exists->fetch()) {
            $problems[] = 'این ایمیل قبلاً ثبت شده است.';
        }

        if ($problems) {
            $errorText = implode(' ', $problems);
            $view = 'users';
        } else {
            $pdo->prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)')
                ->execute([$email, $name, password_hash($password, PASSWORD_DEFAULT), $role]);
            zc_audit((int) $user['id'], 'user_create', 'user', (int) $pdo->lastInsertId());
            $notice = 'کاربر ساخته شد.';
            $view = 'users';
        }
    } elseif ($action === 'content_save' && zc_can_write($user)) {
        $page = (string) ($_POST['page'] ?? '');
        if (zc_page_source($page) === null) {
            $errorText = 'صفحه پیدا نشد.';
        } else {
            $texts = (array) ($_POST['texts'] ?? []);
            $originals = (array) ($_POST['originals'] ?? []);
            $hidden = (array) ($_POST['hidden'] ?? []);
            $saved = 0;
            $upsert = $pdo->prepare(
                'INSERT INTO site_content (page, kind, original, value, hidden, updated_at)
                 VALUES (?, ?, ?, ?, ?, datetime(\'now\'))
                 ON CONFLICT(page, kind, original) DO UPDATE SET value = excluded.value,
                   hidden = excluded.hidden, updated_at = excluded.updated_at'
            );
            $remove = $pdo->prepare('DELETE FROM site_content WHERE page = ? AND kind = ? AND original = ?');

            foreach ($originals as $key => $original) {
                $original = (string) $original;
                if ($original === '') {
                    continue;
                }
                $value = trim((string) ($texts[$key] ?? ''));
                $isHidden = isset($hidden[$key]) ? 1 : 0;
                if ($value === $original && $isHidden === 0) {
                    $remove->execute([$page, 'text', $original]);
                    continue;
                }
                $upsert->execute([$page, 'text', $original, $value, $isHidden]);
                $saved++;
            }
            zc_audit((int) $user['id'], 'content_save', 'site_content', 0);
            $notice = $saved > 0 ? 'تغییرات ذخیره شد.' : 'تغییرات ذخیره شد؛ متن‌های بدون تغییر به حالت اول برگشتند.';
            $_GET['lang'] = explode('/', $page)[0];
            $_GET['page'] = $page;
        }
        $view = 'content';
    } elseif ($action === 'content_image' && zc_can_write($user)) {
        $page = (string) ($_POST['page'] ?? '');
        $original = (string) ($_POST['original'] ?? '');
        $file = $_FILES['image'] ?? null;
        if (zc_page_source($page) === null || $original === '') {
            $errorText = 'درخواست نامعتبر است.';
        } elseif (!$file || (int) $file['error'] !== UPLOAD_ERR_OK) {
            $errorText = 'عکس انتخاب نشده یا آپلود نشد.';
        } elseif ((int) $file['size'] > ZC_MAX_UPLOAD) {
            $errorText = 'حجم عکس باید کمتر از ۱۰ مگابایت باشد.';
        } else {
            $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
            $mime = (string) (function_exists('mime_content_type') ? mime_content_type($file['tmp_name']) : ($file['type'] ?? ''));
            if (!isset($allowed[$mime])) {
                $errorText = 'فقط عکس JPG، PNG، WEBP یا GIF مجاز است.';
            } else {
                $dir = zc_site_root() . '/media/uploads';
                if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
                    $errorText = 'پوشهٔ media/uploads ساخته نشد. دسترسی پوشهٔ media را 755 کنید.';
                } else {
                    $name = bin2hex(random_bytes(12)) . '.' . $allowed[$mime];
                    if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name)) {
                        $errorText = 'عکس ذخیره نشد.';
                    } else {
                        $pdo->prepare(
                            'INSERT INTO site_content (page, kind, original, value, hidden, updated_at)
                             VALUES (?, \'image\', ?, ?, 0, datetime(\'now\'))
                             ON CONFLICT(page, kind, original) DO UPDATE SET value = excluded.value,
                               hidden = 0, updated_at = excluded.updated_at'
                        )->execute([$page, $original, '/media/uploads/' . $name]);
                        zc_audit((int) $user['id'], 'content_image', 'site_content', 0);
                        $notice = 'عکس عوض شد.';
                        $_GET['lang'] = explode('/', $page)[0];
                        $_GET['page'] = $page;
                    }
                }
            }
        }
        $view = 'content';
    } elseif ($action === 'content_image_hide' && zc_can_write($user)) {
        $page = (string) ($_POST['page'] ?? '');
        $original = (string) ($_POST['original'] ?? '');
        if (zc_page_source($page) === null || $original === '') {
            $errorText = 'درخواست نامعتبر است.';
        } else {
            $row = $pdo->prepare("SELECT id, hidden FROM site_content WHERE page = ? AND kind = 'image' AND original = ?");
            $row->execute([$page, $original]);
            $found = $row->fetch();
            if ($found) {
                $next = (int) $found['hidden'] === 1 ? 0 : 1;
                $pdo->prepare("UPDATE site_content SET hidden = ?, updated_at = datetime('now') WHERE id = ?")
                    ->execute([$next, (int) $found['id']]);
            } else {
                $pdo->prepare("INSERT INTO site_content (page, kind, original, value, hidden) VALUES (?, 'image', ?, ?, 1)")
                    ->execute([$page, $original, $original]);
            }
            zc_audit((int) $user['id'], 'content_image_hide', 'site_content', 0);
            $notice = 'وضعیت نمایش عکس عوض شد.';
            $_GET['lang'] = explode('/', $page)[0];
            $_GET['page'] = $page;
        }
        $view = 'content';
    } elseif ($action === 'content_block_add' && zc_can_write($user)) {
        $page = (string) ($_POST['page'] ?? '');
        $text = trim((string) ($_POST['text'] ?? ''));
        $kind = ($_POST['kind'] ?? 'text') === 'image' ? 'block_image' : 'block';
        if (zc_page_source($page) === null || zc_is_global_page($page)) {
            $errorText = 'صفحه پیدا نشد.';
        } elseif ($kind === 'block' && $text === '') {
            $errorText = 'متن خالی است.';
        } else {
            $file = $_FILES['image'] ?? null;
            if ($kind === 'block_image') {
                $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
                $mime = $file && (int) $file['error'] === UPLOAD_ERR_OK
                    ? (string) (function_exists('mime_content_type') ? mime_content_type($file['tmp_name']) : ($file['type'] ?? ''))
                    : '';
                $dir = zc_site_root() . '/media/uploads';
                if (!$file || (int) $file['error'] !== UPLOAD_ERR_OK) {
                    $errorText = 'عکس انتخاب نشده یا آپلود نشد.';
                } elseif ((int) $file['size'] > ZC_MAX_UPLOAD) {
                    $errorText = 'حجم عکس باید کمتر از ۱۰ مگابایت باشد.';
                } elseif (!isset($allowed[$mime]) || (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir))) {
                    $errorText = 'فقط عکس JPG، PNG، WEBP یا GIF مجاز است و پوشهٔ media/uploads باید قابل نوشتن باشد.';
                } else {
                    $name = bin2hex(random_bytes(12)) . '.' . $allowed[$mime];
                    if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name)) {
                        $errorText = 'عکس ذخیره نشد.';
                    } else {
                        $text = '/media/uploads/' . $name;
                    }
                }
            }
            if ($errorText === '') {
                $pdo->prepare('INSERT INTO site_content (page, kind, original, value, hidden) VALUES (?, ?, ?, ?, 0)')
                    ->execute([$page, $kind, bin2hex(random_bytes(8)), mb_substr($text, 0, 5000)]);
                zc_audit((int) $user['id'], 'content_block_add', 'site_content', 0);
                $notice = 'بخش تازه به پایان صفحه اضافه شد.';
                $_GET['lang'] = explode('/', $page)[0];
                $_GET['page'] = $page;
            }
        }
        $view = 'content';
    } elseif ($action === 'content_block_save' && zc_can_write($user)) {
        $id = (int) ($_POST['id'] ?? 0);
        $text = trim((string) ($_POST['text'] ?? ''));
        $page = (string) ($_POST['page'] ?? '');
        if ($id > 0 && $text !== '') {
            $pdo->prepare("UPDATE site_content SET value = ?, updated_at = datetime('now') WHERE id = ? AND kind = 'block'")
                ->execute([mb_substr($text, 0, 5000), $id]);
            zc_audit((int) $user['id'], 'content_block_save', 'site_content', $id);
            $notice = 'متن بخش ذخیره شد.';
        } else {
            $errorText = 'متن خالی است.';
        }
        $_GET['lang'] = explode('/', $page)[0];
        $_GET['page'] = $page;
        $view = 'content';
    } elseif ($action === 'content_block_delete' && zc_can_write($user)) {
        $id = (int) ($_POST['id'] ?? 0);
        $pdo->prepare("DELETE FROM site_content WHERE id = ? AND kind = 'block'")->execute([$id]);
        zc_audit((int) $user['id'], 'content_block_delete', 'site_content', $id);
        $notice = 'بخش پاک شد.';
        $_GET['lang'] = explode('/', (string) ($_POST['page'] ?? ''))[0];
        $_GET['page'] = (string) ($_POST['page'] ?? '');
        $view = 'content';
    } elseif ($action === 'content_reset' && zc_can_write($user)) {
        $page = (string) ($_POST['page'] ?? '');
        $kind = (string) ($_POST['kind'] ?? 'text');
        $original = (string) ($_POST['original'] ?? '');
        $pdo->prepare('DELETE FROM site_content WHERE page = ? AND kind = ? AND original = ?')
            ->execute([$page, $kind, $original]);
        zc_audit((int) $user['id'], 'content_reset', 'site_content', 0);
        $notice = 'به حالت اول برگشت.';
        $_GET['lang'] = explode('/', $page)[0];
        $_GET['page'] = $page;
        $view = 'content';
    } elseif ($action === 'content_reset_page' && zc_can_write($user)) {
        $page = (string) ($_POST['page'] ?? '');
        $pdo->prepare("DELETE FROM site_content WHERE page = ? AND kind IN ('text', 'image')")
            ->execute([$page]);
        zc_audit((int) $user['id'], 'content_reset_page', 'site_content', 0);
        $notice = 'همهٔ متن‌ها و عکس‌های این صفحه به حالت اول برگشتند.';
        $_GET['lang'] = explode('/', $page)[0];
        $_GET['page'] = $page;
        $view = 'content';
    } elseif ($action === 'user_toggle' && $user['role'] === 'admin') {
        $id = (int) ($_POST['id'] ?? 0);
        if ($id !== (int) $user['id']) {
            $pdo->prepare('UPDATE users SET is_active = CASE is_active WHEN 1 THEN 0 ELSE 1 END WHERE id = ?')
                ->execute([$id]);
            zc_audit((int) $user['id'], 'user_toggle', 'user', $id);
            $notice = 'وضعیت کاربر عوض شد.';
        }
        $view = 'users';
    }
}

$isSetup = $userCount === 0 && $user === null;
if (!$user && !$isSetup) {
    $view = 'login';
}

if ($user && $view === 'users' && $user['role'] !== 'admin') {
    $view = 'dashboard';
}

/* -------------------------------------------------------------------- views */

function zc_layout(string $title, string $body, ?array $user, bool $showNav = true): void
{
    $base = rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/index.php'), '/');
    echo '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">';
    echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<meta name="robots" content="noindex, nofollow">';
    echo '<title>' . zc_e($title) . ' | پنل مدیریت ذوچن</title>';
    echo '<style>
:root{--navy:#0d1f33;--copper:#b06a2c;--line:#e3e8ee;--muted:#6b7a8c}
*{box-sizing:border-box}
body{margin:0;background:#f5f7fa;color:#16212e;font-family:Vazirmatn,Tahoma,"Segoe UI",sans-serif;font-size:14px;line-height:1.8}
a{color:#0d1f33}
header{background:var(--navy);color:#fff;padding:14px 22px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between}
header a{color:#dfe7f0;text-decoration:none;margin-inline-end:16px;font-size:13px}
header a:hover{color:#fff}
header strong{font-weight:600;letter-spacing:.02em}
main{max-width:1080px;margin:0 auto;padding:24px 18px 60px}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:22px;margin-bottom:18px}
h1{font-size:20px;margin:0 0 16px}
h2{font-size:16px;margin:0 0 12px}
label{display:block;font-size:12.5px;color:var(--muted);margin-bottom:6px}
input,select,textarea{width:100%;padding:10px 12px;border:1px solid #cfd8e3;border-radius:9px;font:inherit;background:#fff}
textarea{min-height:110px}
button{font:inherit;cursor:pointer;border:0;border-radius:9px;padding:10px 18px;background:var(--navy);color:#fff}
button.ghost{background:#fff;color:var(--navy);border:1px solid #cfd8e3}
button.danger{background:#a12c2c}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:right;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--muted);font-weight:600;font-size:12px}
dl{display:grid;grid-template-columns:150px 1fr;gap:8px 14px;margin:0}
dt{color:var(--muted);font-size:12.5px}
dd{margin:0}
.badge{display:inline-block;padding:2px 9px;border-radius:99px;background:#eef3f9;font-size:11.5px}
.notice{background:#e8f6ee;border:1px solid #b9e3c8;color:#1c6b3d;border-radius:10px;padding:10px 14px;margin-bottom:16px}
.error{background:#fdecec;border:1px solid #f2c2c2;color:#8f2020;border-radius:10px;padding:10px 14px;margin-bottom:16px}
.muted{color:var(--muted);font-size:12.5px}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}
.stat{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.stat b{display:block;font-size:26px;color:var(--navy)}
.stat span{color:var(--muted);font-size:12.5px}
.rtl-ltr{direction:ltr;text-align:left;font-family:ui-monospace,monospace}
.empty{padding:26px;text-align:center;color:var(--muted)}
.table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
.bulk{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px}
.bulk .grow{flex:1;min-width:170px}
.bulk label{margin:0}
.pick{width:18px;height:18px;accent-color:var(--copper)}
.check-col{width:38px}
@media (max-width:760px){
  header{padding:12px 14px;gap:10px}
  header nav{display:flex;flex-wrap:wrap;gap:6px 0}
  header a{margin-inline-end:10px;font-size:12.5px}
  main{padding:16px 12px 48px}
  .card{padding:16px 14px;border-radius:12px}
  dl{grid-template-columns:1fr;gap:2px}
  dt{margin-top:10px}
  h1{font-size:18px}
  th,td{padding:8px 6px;font-size:12.5px}
  table{min-width:640px}
  button{padding:10px 14px;font-size:12.5px}
  .bulk .grow{width:100%}
  /* The messages table becomes a list of rows on a phone. */
  .msg-table{min-width:0}
  .msg-table thead{display:none}
  .msg-table tr{display:grid;grid-template-columns:26px 1fr;gap:2px 8px;padding:12px 0;border-bottom:1px solid var(--line)}
  .msg-table td{display:block;border:0;padding:0;grid-column:2}
  .msg-table td.check-col{grid-row:1 / span 4;grid-column:1;padding-top:3px}
  .msg-table td.date{direction:ltr;text-align:right;font-size:11.5px;color:var(--muted)}
  .msg-table td.subj{font-weight:600;color:#16212e;margin-top:2px}
  .msg-table td.type,.msg-table td.state,.msg-table td.act{display:inline-block;width:auto;margin-top:4px;margin-inline-end:12px;font-size:12px}
}
</style></head><body>';

    if ($showNav && $user) {
        echo '<header><div><strong>پنل مدیریت ذوچن</strong></div><nav>';
        echo '<a href="' . zc_e($base) . '/index.php?view=dashboard">داشبورد</a>';
        echo '<a href="' . zc_e($base) . '/index.php?view=messages">پیام‌ها</a>';
        echo '<a href="' . zc_e($base) . '/index.php?view=quotes">استعلام‌ها</a>';
        echo '<a href="' . zc_e($base) . '/index.php?view=content">محتوای سایت</a>';
        if ($user['role'] === 'admin') {
            echo '<a href="' . zc_e($base) . '/index.php?view=users">کاربران</a>';
        }
        echo '<a href="' . zc_e($base) . '/../">نمایش سایت</a>';
        echo '</nav><form method="post" style="margin:0">';
        echo '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">';
        echo '<input type="hidden" name="action" value="logout">';
        echo '<button class="ghost" type="submit">خروج</button></form></header>';
    }

    echo '<main>' . $body . '</main></body></html>';
}

$base = rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/index.php'), '/');

if ($isSetup) {
    $body = '<div class="card"><h1>ساخت مدیر اول</h1>'
        . '<p class="muted">این فرم فقط یک بار نشان داده می‌شود. بعد از ساخت مدیر، ورود با ایمیل و رمز انجام می‌شود.</p>';
    if ($errorText !== '') {
        $body .= '<div class="error">' . zc_e($errorText) . '</div>';
    }
    $body .= '<form method="post"><input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
        . '<input type="hidden" name="action" value="setup">'
        . '<div class="grid"><div><label>نام و نام خانوادگی</label><input name="name" required autocomplete="name"></div>'
        . '<div><label>ایمیل</label><input name="email" type="email" dir="ltr" required autocomplete="username"></div></div>'
        . '<div class="grid" style="margin-top:12px"><div><label>رمز عبور (حداقل ۱۲ کاراکتر، حرف بزرگ و کوچک، عدد و علامت)</label>'
        . '<input name="password" type="password" dir="ltr" required autocomplete="new-password"></div>'
        . '<div><label>تکرار رمز عبور</label><input name="password_confirm" type="password" dir="ltr" required autocomplete="new-password"></div></div>'
        . '<div style="margin-top:18px"><button type="submit">ساخت مدیر و ورود</button></div></form></div>';
    zc_layout('ساخت مدیر', $body, null, false);
    exit;
}

if (!$user) {
    $body = '<div class="card" style="max-width:430px;margin:60px auto"><h1>ورود به پنل</h1>';
    if ($errorText !== '') {
        $body .= '<div class="error">' . zc_e($errorText) . '</div>';
    }
    $body .= '<form method="post"><input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
        . '<input type="hidden" name="action" value="login">'
        . '<div><label>ایمیل</label><input name="email" type="email" dir="ltr" required autocomplete="username"></div>'
        . '<div style="margin-top:12px"><label>رمز عبور</label><input name="password" type="password" dir="ltr" required autocomplete="current-password"></div>'
        . '<div style="margin-top:18px"><button type="submit">ورود</button></div></form>'
        . '<p class="muted" style="margin-top:14px">رمز را فراموش کردید؟ از هاست فایل <code>data/zouchan.sqlite</code> را دانلود کنید و با یک برنامهٔ SQLite رمز را عوض کنید؛ یا اگر داده‌ای ندارید، همان فایل را حذف کنید تا فرم ساخت مدیر دوباره باز شود.</p></div>';
    zc_layout('ورود', $body, null, false);
    exit;
}

$nav = '';
if ($notice !== '') {
    $nav .= '<div class="notice">' . zc_e($notice) . '</div>';
}
if ($errorText !== '') {
    $nav .= '<div class="error">' . zc_e($errorText) . '</div>';
}

if ($view === 'messages') {
    $rows = $pdo->query('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT 300')->fetchAll();
    $canWrite = $user['role'] !== 'viewer';
    $body = $nav . '<div class="card"><h1>پیام‌های فرم تماس</h1>';
    if (!$rows) {
        $body .= '<p class="empty">هنوز پیامی ثبت نشده است.</p>';
    } else {
        $body .= '<form method="post" id="bulk-form">'
            . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
            . '<input type="hidden" name="action" value="message_bulk">'
            . '<div class="bulk">';
        if ($canWrite) {
            $body .= '<label style="display:inline-flex;align-items:center;gap:8px">'
                . '<input class="pick" type="checkbox" data-check-all> انتخاب همه</label>';
        }
        $body .= '<span class="grow muted" data-count>هیچ پیامی انتخاب نشده</span>';
        if ($canWrite) {
            $body .= '<button type="submit" name="op" value="read">خوانده‌شده</button>'
                . '<button type="submit" name="op" value="archived" class="ghost">بایگانی</button>'
                . '<button type="submit" name="op" value="delete" class="danger"'
                . ' onclick="return confirm(\'پیام‌های انتخاب‌شده پاک شوند؟ این کار برگشت‌پذیر نیست.\')">'
                . 'پاک کردن انتخاب‌شده‌ها</button>';
        }
        $body .= '</div><div class="table-wrap"><table class="msg-table"><thead><tr>';
        if ($canWrite) {
            $body .= '<th class="check-col"></th>';
        }
        $body .= '<th>تاریخ</th><th>فرستنده</th><th>موضوع</th><th>نوع</th><th>وضعیت</th><th></th></tr></thead><tbody>';
        foreach ($rows as $row) {
            $body .= '<tr>';
            if ($canWrite) {
                $body .= '<td class="check-col"><input class="pick" type="checkbox" name="ids[]" value="'
                    . (int) $row['id'] . '" aria-label="انتخاب پیام"></td>';
            }
            $body .= '<td class="date rtl-ltr">' . zc_e(substr((string) $row['created_at'], 0, 16)) . '</td>'
                . '<td class="who">' . zc_e($row['name']) . '<div class="muted" dir="ltr">' . zc_e($row['email']) . '</div></td>'
                . '<td class="subj">' . zc_e($row['subject']) . '</td>'
                . '<td class="type">' . zc_e($row['type']) . '</td>'
                . '<td class="state"><span class="badge">' . zc_e($messageStatuses[$row['status']] ?? $row['status']) . '</span></td>'
                . '<td class="act"><a href="' . zc_e($base) . '/index.php?view=message&id=' . (int) $row['id'] . '">بازکردن</a></td></tr>';
        }
        $body .= '</tbody></table></div></form>'
            . '<script>(function(){var f=document.getElementById("bulk-form");if(!f){return;}'
            . 'var all=f.querySelector("[data-check-all]");'
            . 'var boxes=f.querySelectorAll(\'input[name="ids[]"]\');'
            . 'var count=f.querySelector("[data-count]");'
            . 'function sync(){var n=f.querySelectorAll(\'input[name="ids[]"]:checked\').length;'
            . 'if(count){count.textContent=n?(n+" پیام انتخاب شده"):"هیچ پیامی انتخاب نشده";}'
            . 'if(all){all.checked=n>0&&n===boxes.length;}}'
            . 'if(all){all.addEventListener("change",function(){boxes.forEach(function(b){b.checked=all.checked;});sync();});}'
            . 'boxes.forEach(function(b){b.addEventListener("change",sync);});sync();})();</script>';
    }
    $body .= '</div>';
}

if ($view === 'message') {
    $id = (int) ($_GET['id'] ?? 0);
    $stmt = $pdo->prepare('SELECT * FROM contact_messages WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        header('Location: index.php?view=messages');
        exit;
    }
    $body = $nav . '<div class="card"><h1>' . zc_e($row['subject']) . '</h1><dl>'
        . '<dt>نام</dt><dd>' . zc_e($row['name']) . '</dd>'
        . '<dt>شرکت</dt><dd>' . zc_e((string) ($row['company'] ?? '—')) . '</dd>'
        . '<dt>ایمیل</dt><dd class="rtl-ltr"><a href="mailto:' . zc_e($row['email']) . '">' . zc_e($row['email']) . '</a></dd>'
        . '<dt>تلفن</dt><dd class="rtl-ltr">' . zc_e((string) ($row['phone'] ?? '—')) . '</dd>'
        . '<dt>کشور</dt><dd>' . zc_e((string) ($row['country'] ?? '—')) . '</dd>'
        . '<dt>زبان</dt><dd>' . zc_e($row['locale']) . '</dd>'
        . '<dt>تاریخ</dt><dd class="rtl-ltr">' . zc_e($row['created_at']) . '</dd>'
        . '<dt>وضعیت</dt><dd><span class="badge">' . zc_e($messageStatuses[$row['status']] ?? $row['status']) . '</span></dd>'
        . '<dt>متن</dt><dd>' . nl2br(zc_e($row['message'])) . '</dd></dl>';

    if ($user['role'] !== 'viewer') {
        $body .= '<form method="post" style="margin-top:20px;display:flex;gap:10px;align-items:flex-end;max-width:340px">'
            . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
            . '<input type="hidden" name="action" value="message_status">'
            . '<input type="hidden" name="id" value="' . (int) $row['id'] . '">'
            . '<div style="flex:1"><label>تغییر وضعیت</label><select name="status">';
        foreach ($messageStatuses as $key => $label) {
            $body .= '<option value="' . zc_e($key) . '"' . ($row['status'] === $key ? ' selected' : '') . '>' . zc_e($label) . '</option>';
        }
        $body .= '</select></div><button type="submit">ذخیره</button></form>'
            . '<form method="post" style="margin-top:12px" onsubmit="return confirm(\'این پیام پاک شود؟ این کار برگشت‌پذیر نیست.\')">'
            . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
            . '<input type="hidden" name="action" value="message_delete">'
            . '<input type="hidden" name="id" value="' . (int) $row['id'] . '">'
            . '<button type="submit" class="danger">پاک کردن این پیام</button></form>';
    }

    $body .= '<p style="margin-top:18px"><a href="' . zc_e($base) . '/index.php?view=messages">بازگشت به فهرست</a></p></div>';
}

if ($view === 'quotes') {
    $rows = $pdo->query(
        'SELECT q.*, (SELECT COUNT(*) FROM quote_attachments a WHERE a.quote_id = q.id) AS files
         FROM quote_requests q ORDER BY q.created_at DESC, q.id DESC LIMIT 300'
    )->fetchAll();
    $body = $nav . '<div class="card"><h1>استعلام قیمت‌ها</h1>';
    if (!$rows) {
        $body .= '<p class="empty">هنوز استعلامی ثبت نشده است.</p>';
    } else {
        $body .= '<div class="table-wrap"><table><thead><tr><th>تاریخ</th><th>کد رهگیری</th><th>خریدار</th><th>محصول</th><th>وضعیت</th><th></th></tr></thead><tbody>';
        foreach ($rows as $row) {
            $body .= '<tr><td class="rtl-ltr">' . zc_e(substr((string) $row['created_at'], 0, 16)) . '</td>'
                . '<td class="rtl-ltr">' . zc_e($row['tracking_code']) . '</td>'
                . '<td>' . zc_e($row['full_name']) . '<div class="muted" dir="ltr">' . zc_e($row['email']) . '</div></td>'
                . '<td>' . zc_e((string) ($row['product_name'] ?? '—'))
                . ((int) $row['files'] > 0 ? '<div class="muted">' . (int) $row['files'] . ' پیوست</div>' : '') . '</td>'
                . '<td><span class="badge">' . zc_e($quoteStatuses[$row['status']] ?? $row['status']) . '</span></td>'
                . '<td><a href="' . zc_e($base) . '/index.php?view=quote&id=' . (int) $row['id'] . '">بازکردن</a></td></tr>';
        }
        $body .= '</tbody></table></div>';
    }
    $body .= '</div>';
}

if ($view === 'quote') {
    $id = (int) ($_GET['id'] ?? 0);
    $stmt = $pdo->prepare('SELECT * FROM quote_requests WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        header('Location: index.php?view=quotes');
        exit;
    }
    $files = $pdo->prepare('SELECT * FROM quote_attachments WHERE quote_id = ?');
    $files->execute([$id]);
    $fileRows = $files->fetchAll();

    $dimensions = trim(($row['diameter'] ?? '') . ' × ' . ($row['length'] ?? ''), ' ×');
    $body = $nav . '<div class="card"><h1>استعلام <span class="rtl-ltr">' . zc_e($row['tracking_code']) . '</span></h1><dl>'
        . '<dt>نام خریدار</dt><dd>' . zc_e($row['full_name']) . '</dd>'
        . '<dt>شرکت</dt><dd>' . zc_e($row['company']) . '</dd>'
        . '<dt>ایمیل</dt><dd class="rtl-ltr"><a href="mailto:' . zc_e($row['email']) . '">' . zc_e($row['email']) . '</a></dd>'
        . '<dt>تلفن</dt><dd class="rtl-ltr">' . zc_e($row['phone']) . '</dd>'
        . '<dt>کشور</dt><dd>' . zc_e($row['country']) . '</dd>'
        . '<dt>محصول</dt><dd>' . zc_e((string) ($row['product_name'] ?? '—')) . '</dd>'
        . '<dt>آلیاژ</dt><dd class="rtl-ltr">' . zc_e((string) ($row['alloy_grade'] ?? '—')) . '</dd>'
        . '<dt>مقطع</dt><dd>' . zc_e((string) ($row['shape'] ?? '—')) . '</dd>'
        . '<dt>ابعاد</dt><dd class="rtl-ltr">' . zc_e($dimensions !== '' ? $dimensions : '—') . '</dd>'
        . '<dt>مقدار</dt><dd class="rtl-ltr">' . zc_e(trim(($row['quantity'] ?? '') . ' ' . ($row['unit'] ?? ''))) . '</dd>'
        . '<dt>توضیحات</dt><dd>' . nl2br(zc_e((string) ($row['requirements'] ?? '—'))) . '</dd>'
        . '<dt>تاریخ</dt><dd class="rtl-ltr">' . zc_e($row['created_at']) . '</dd>'
        . '<dt>وضعیت</dt><dd><span class="badge">' . zc_e($quoteStatuses[$row['status']] ?? $row['status']) . '</span></dd>'
        . '<dt>پیوست‌ها</dt><dd>';

    if (!$fileRows) {
        $body .= '—';
    } else {
        foreach ($fileRows as $file) {
            $body .= '<a href="' . zc_e($base) . '/download.php?id=' . (int) $file['id'] . '">'
                . zc_e($file['filename']) . '</a> <span class="muted">('
                . zc_e(number_format(((int) $file['size']) / 1024, 0)) . ' KB)</span><br>';
        }
    }

    $body .= '</dd></dl>';

    if ($user['role'] !== 'viewer') {
        $body .= '<form method="post" style="margin-top:20px;display:flex;gap:10px;align-items:flex-end;max-width:340px">'
            . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
            . '<input type="hidden" name="action" value="quote_status">'
            . '<input type="hidden" name="id" value="' . (int) $row['id'] . '">'
            . '<div style="flex:1"><label>تغییر وضعیت</label><select name="status">';
        foreach ($quoteStatuses as $key => $label) {
            $body .= '<option value="' . zc_e($key) . '"' . ($row['status'] === $key ? ' selected' : '') . '>' . zc_e($label) . '</option>';
        }
        $body .= '</select></div><button type="submit">ذخیره</button></form>';
    }

    $body .= '<p style="margin-top:18px"><a href="' . zc_e($base) . '/index.php?view=quotes">بازگشت به فهرست</a></p></div>';
}

if ($view === 'users') {
    $rows = $pdo->query('SELECT id, email, name, role, is_active, created_at, last_login_at FROM users ORDER BY id')->fetchAll();
    $body = $nav . '<div class="card"><h1>کاربران پنل</h1><div class="table-wrap"><table><thead><tr><th>نام</th><th>ایمیل</th><th>نقش</th><th>وضعیت</th><th>آخرین ورود</th><th></th></tr></thead><tbody>';
    foreach ($rows as $row) {
        $body .= '<tr><td>' . zc_e($row['name']) . '</td>'
            . '<td class="rtl-ltr">' . zc_e($row['email']) . '</td>'
            . '<td>' . zc_e($roles[$row['role']] ?? $row['role']) . '</td>'
            . '<td>' . ((int) $row['is_active'] === 1 ? 'فعال' : 'غیرفعال') . '</td>'
            . '<td class="rtl-ltr">' . zc_e((string) ($row['last_login_at'] ?? '—')) . '</td>'
            . '<td>';
        if ((int) $row['id'] !== (int) $user['id']) {
            $body .= '<form method="post" style="margin:0"><input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                . '<input type="hidden" name="action" value="user_toggle"><input type="hidden" name="id" value="' . (int) $row['id'] . '">'
                . '<button class="ghost" type="submit">' . ((int) $row['is_active'] === 1 ? 'غیرفعال' : 'فعال') . '</button></form>';
        }
        $body .= '</td></tr>';
    }
    $body .= '</tbody></table></div>';

    $body .= '<h2 style="margin-top:26px">افزودن کاربر</h2><form method="post">'
        . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
        . '<input type="hidden" name="action" value="user_create">'
        . '<div class="grid"><div><label>نام</label><input name="name" required></div>'
        . '<div><label>ایمیل</label><input name="email" type="email" dir="ltr" required></div>'
        . '<div><label>رمز عبور</label><input name="password" type="password" dir="ltr" required></div>'
        . '<div><label>نقش</label><select name="role">';
    foreach ($roles as $key => $label) {
        $body .= '<option value="' . zc_e($key) . '">' . zc_e($label) . '</option>';
    }
    $body .= '</select></div></div><div style="margin-top:16px"><button type="submit">ساخت کاربر</button></div></form></div>';
}

if ($view === 'content') {
    $allPages = zc_site_pages();
    $lang = (string) ($_GET['lang'] ?? 'fa');
    if (!isset($allPages[$lang])) {
        $lang = (string) (array_key_first($allPages) ?? 'fa');
    }
    $list = $allPages[$lang] ?? [];
    $sharedKey = '*' . $lang;
    $choices = $list ? array_merge($list, [$sharedKey]) : [];
    $page = (string) ($_GET['page'] ?? ($list[0] ?? ''));
    if (!in_array($page, $choices, true)) {
        $page = (string) ($list[0] ?? '');
    }

    $pageNames = [
        'index.html' => 'صفحهٔ اصلی',
        'about' => 'درباره ما', 'products' => 'محصولات', 'quality' => 'کیفیت', 'technology' => 'تکنولوژی',
        'industries' => 'صنایع', 'news' => 'اخبار', 'contact' => 'تماس', 'gallery' => 'گالری',
        'quote' => 'استعلام قیمت', 'faq' => 'سوالات متداول', 'careers' => 'فرصت‌های شغلی',
        'cooperation' => 'همکاری', 'exhibitions' => 'نمایشگاه‌ها', 'legal' => 'قوانین', 'settings' => 'تنظیمات',
    ];
    $pageLabel = static function (string $path) use ($pageNames): string {
        if (str_starts_with($path, '*')) {
            return 'سربرگ و پابرگ مشترک همهٔ صفحات';
        }
        $inner = trim(str_replace(['index.html', '/index.html'], '', $path), '/');
        $segments = array_filter(explode('/', $inner), static fn ($part): bool => $part !== '' && $part !== $path);
        array_shift($segments);
        if (!$segments) {
            return $pageNames['index.html'];
        }
        $names = array_map(static fn ($slug): string => $pageNames[$slug] ?? $slug, array_values($segments));
        return implode(' ← ', $names);
    };

    $body = $nav . '<div class="card"><h1>محتوای سایت</h1>'
        . '<p class="muted">اینجا متن و عکس هر صفحه را می‌بینید و عوض می‌کنید. نیازی به کدنویسی نیست. تغییرات فوراً روی سایت نمایش داده می‌شود.</p>';

    if (!$list) {
        $body .= '<p class="empty">صفحه‌ای پیدا نشد. مطمئن شوید فایل‌های سایت (پوشه‌های fa، en، tr) کنار پوشهٔ admin هستند.</p></div>';
    } else {
        $body .= '<form method="get" class="grid" style="align-items:end">'
            . '<input type="hidden" name="view" value="content">'
            . '<div><label>زبان</label><select name="lang" onchange="this.form.page.selectedIndex=0;this.form.submit()">';
        foreach (['fa' => 'فارسی', 'en' => 'English', 'tr' => 'Türkçe'] as $code => $label) {
            if (!isset($allPages[$code])) {
                continue;
            }
            $body .= '<option value="' . zc_e($code) . '"' . ($lang === $code ? ' selected' : '') . '>' . zc_e($label) . '</option>';
        }
        $body .= '</select></div><div><label>صفحه</label><select name="page" onchange="this.form.submit()">';
        foreach ($choices as $item) {
            $body .= '<option value="' . zc_e($item) . '"' . ($page === $item ? ' selected' : '') . '>'
                . zc_e($pageLabel($item)) . ' <span>(' . zc_e($item) . ')</span></option>';
        }
        $body .= '</select></div><div><button type="submit" class="ghost">نمایش</button></div></form>'
            . '<p class="muted" style="margin-top:10px"><a href="/' . zc_e(zc_is_global_page($page) ? $lang . '/' : $page) . '" target="_blank" rel="noopener">دیدن این صفحه در سایت ↗</a></p></div>';

        if ($page !== '') {
            $items = zc_is_global_page($page)
                ? zc_shared_items($lang)
                : zc_page_items((string) zc_page_source($page));
            $state = zc_content_state($pdo, $page);

            $body .= '<div class="card"><h2>متن‌ها</h2>'
                . '<p class="muted">' . (zc_is_global_page($page)
                    ? 'این متن‌ها در همهٔ صفحه‌های این زبان تکرار می‌شوند (منو، عنوان‌ها، پابرگ). تغییر هر کدام روی همهٔ صفحه‌ها اعمال می‌شود.'
                    : 'هر کادر یک متن روی صفحه است. متن را عوض کنید و ذخیره بزنید. برای پاک کردن یک جمله، کادر را خالی کنید؛ برای برداشتن کامل یک تکه، «پنهان» را بزنید.')
                . '</p>'
                . '<input type="search" id="cms-filter" placeholder="جست‌وجوی متن…" style="margin-bottom:14px">';

            if (!$items['texts']) {
                $body .= '<p class="empty">متنی روی این صفحه پیدا نشد.</p>';
            } else {
                $body .= '<form method="post" id="cms-texts">'
                    . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                    . '<input type="hidden" name="action" value="content_save">'
                    . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                    . '<div class="table-wrap"><table><thead><tr><th>متن فعلی سایت</th><th style="width:44%">متن جدید</th><th style="width:110px">حذف از سایت</th><th style="width:70px"></th></tr></thead><tbody>';

                $index = 0;
                foreach ($items['texts'] as $item) {
                    $key = $item['key'];
                    $saved = $state['text:' . $item['text']] ?? null;
                    $value = $saved !== null ? (string) $saved['value'] : (string) $item['text'];
                    $isHidden = $saved !== null && (int) $saved['hidden'] === 1;
                    $index++;
                    $body .= '<tr data-cms-row>' . '<td>' . zc_e($item['text']);
                    if ($item['count'] > 1) {
                        $body .= ' <span class="muted">(' . (int) $item['count'] . ' بار)</span>';
                    }
                    $body .= '</td><td>'
                        . '<input type="hidden" name="originals[' . $index . ']" value="' . zc_e($item['text']) . '">'
                        . '<textarea name="texts[' . $index . ']" rows="2">' . zc_e($value) . '</textarea></td>'
                        . '<td><label style="display:inline-flex;gap:8px;align-items:center;margin:0"><input class="pick" type="checkbox" name="hidden[' . $index . ']" value="1"' . ($isHidden ? ' checked' : '') . '> پنهان</label></td>'
                        . '<td>' . ($saved !== null ? '<span class="badge">ویرایش‌شده</span>' : '') . '</td></tr>';
                }
                $body .= '</tbody></table></div><div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px"><button type="submit">ذخیرهٔ متن‌ها</button></div></form>'
                    . '<form method="post" style="margin-top:10px" onsubmit="return confirm(\'همهٔ متن‌ها و عکس‌های این صفحه به حالت اول برگردند؟\')">'
                    . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                    . '<input type="hidden" name="action" value="content_reset_page">'
                    . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                    . '<button type="submit" class="ghost">برگرداندن همهٔ این صفحه به حالت اول</button></form>'
                    . '<script>(function(){var box=document.getElementById("cms-filter");'
                    . 'if(box){box.addEventListener("input",function(){var q=box.value.trim();'
                    . 'document.querySelectorAll("tr[data-cms-row]").forEach(function(row){'
                    . 'row.style.display=!q||row.textContent.indexOf(q)>-1?"":"none";});});}'
                    . 'var form=document.getElementById("cms-texts");'
                    . 'if(form){form.addEventListener("submit",function(){'
                    . 'form.querySelectorAll("tr[data-cms-row]").forEach(function(row){'
                    . 'var ta=row.querySelector("textarea"),orig=row.querySelector(\'input[name^="originals"]\'),hid=row.querySelector(\'input[type="checkbox"]\');'
                    . 'if(ta&&orig&&hid&&!hid.checked&&ta.value.trim()===orig.value){ta.disabled=true;orig.disabled=true;}});});}'
                    . '})();</script>';
            }
            $body .= '</div>';

            $body .= '<div class="card"><h2>عکس‌ها</h2>';
            if (!$items['images']) {
                $body .= '<p class="empty">عکسی روی این صفحه پیدا نشد.</p>';
            } else {
                $body .= '<p class="muted">برای هر عکس، یک فایل تازه انتخاب کنید و «جایگزین کن» را بزنید. بهترین اندازه همان اندازهٔ عکس فعلی است.</p>';
                foreach ($items['images'] as $image) {
                    $saved = $state['image:' . $image['src']] ?? null;
                    $current = $saved !== null && trim((string) $saved['value']) !== '' ? (string) $saved['value'] : (string) $image['src'];
                    $isHidden = $saved !== null && (int) $saved['hidden'] === 1;
                    $body .= '<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;border-top:1px solid var(--line);padding:14px 0">'
                        . '<img src="' . zc_e($current) . '" alt="' . zc_e($image['alt']) . '" style="width:150px;height:96px;object-fit:cover;border-radius:10px;border:1px solid var(--line);background:#fff;' . ($isHidden ? 'opacity:.35;' : '') . '">'
                        . '<div style="flex:1;min-width:200px"><div class="muted rtl-ltr" style="word-break:break-all">' . zc_e($current) . '</div>'
                        . ($saved !== null ? ' <span class="badge">عوض شده</span>' : '')
                        . ($isHidden ? ' <span class="badge">پنهان است</span>' : '')
                        . '<form method="post" enctype="multipart/form-data" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px">'
                        . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                        . '<input type="hidden" name="action" value="content_image">'
                        . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                        . '<input type="hidden" name="original" value="' . zc_e($image['src']) . '">'
                        . '<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" required style="flex:1;min-width:180px">'
                        . '<button type="submit">جایگزین کن</button></form>'
                        . '<form method="post" style="margin-top:8px">'
                        . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                        . '<input type="hidden" name="action" value="content_image_hide">'
                        . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                        . '<input type="hidden" name="original" value="' . zc_e($image['src']) . '">'
                        . '<button type="submit" class="ghost">' . ($isHidden ? 'نمایش دوبارهٔ عکس' : 'پنهان کردن عکس') . '</button></form></div>';
                    if ($saved !== null) {
                        $body .= '<form method="post" style="margin:0"><input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                            . '<input type="hidden" name="action" value="content_reset">'
                            . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                            . '<input type="hidden" name="kind" value="image">'
                            . '<input type="hidden" name="original" value="' . zc_e($image['src']) . '">'
                            . '<button type="submit" class="ghost">عکس اصلی</button></form>';
                    }
                    $body .= '</div>';
                }
            }
            $body .= '</div>';

            if (zc_is_global_page($page)) {
                $body .= '<div class="card"><h2>بخش‌های اضافه‌شده</h2>'
                    . '<p class="muted">افزودن بخش تازه برای یک صفحه است. برای گذاشتن خبر یا اطلاعیه، از فهرست بالا صفحهٔ «اخبار» (یا هر صفحهٔ دیگر) را انتخاب کنید.</p></div>';
            } else {
                $blocks = $pdo->prepare("SELECT id, kind, value FROM site_content WHERE page = ? AND kind IN ('block', 'block_image') ORDER BY id");
                $blocks->execute([$page]);
                $blockRows = $blocks->fetchAll();
                $body .= '<div class="card"><h2>بخش‌های اضافه‌شده</h2>'
                    . '<p class="muted">هر متن یا عکسی که اینجا اضافه کنید، به پایان همین صفحه روی سایت اضافه می‌شود. برای خبر تازه یا اطلاعیه خوب است. هر خط، یک پاراگراف می‌شود.</p>';
                foreach ($blockRows as $block) {
                    if ($block['kind'] === 'block_image') {
                        $body .= '<div style="border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin-bottom:10px;display:flex;gap:12px;align-items:flex-start;justify-content:space-between">'
                            . '<img src="' . zc_e($block['value']) . '" alt="" style="width:140px;height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--line);background:#fff">'
                            . '<form method="post" style="margin:0;flex:0 0 auto"><input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                            . '<input type="hidden" name="action" value="content_block_delete">'
                            . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                            . '<input type="hidden" name="id" value="' . (int) $block['id'] . '">'
                            . '<button type="submit" class="danger">پاک کردن</button></form></div>';
                        continue;
                    }
                    $body .= '<div style="border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin-bottom:10px">'
                        . '<form method="post" style="margin:0"><input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                        . '<input type="hidden" name="action" value="content_block_save">'
                        . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                        . '<input type="hidden" name="id" value="' . (int) $block['id'] . '">'
                        . '<textarea name="text" rows="3" required>' . zc_e($block['value']) . '</textarea>'
                        . '<div style="margin-top:8px"><button type="submit">ذخیرهٔ این بخش</button></div></form>'
                        . '<form method="post" style="margin:8px 0 0"><input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                        . '<input type="hidden" name="action" value="content_block_delete">'
                        . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                        . '<input type="hidden" name="id" value="' . (int) $block['id'] . '">'
                        . '<button type="submit" class="danger">پاک کردن</button></form></div>';
                }
                $body .= '<form method="post" style="margin-top:14px">'
                    . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                    . '<input type="hidden" name="action" value="content_block_add">'
                    . '<input type="hidden" name="kind" value="text">'
                    . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                    . '<label>متن تازه</label><textarea name="text" rows="4" required></textarea>'
                    . '<div style="margin-top:12px"><button type="submit">افزودن متن به پایان صفحه</button></div></form>'
                    . '<form method="post" enctype="multipart/form-data" style="margin-top:14px;border-top:1px solid var(--line);padding-top:14px">'
                    . '<input type="hidden" name="csrf" value="' . zc_e(zc_csrf_token()) . '">'
                    . '<input type="hidden" name="action" value="content_block_add">'
                    . '<input type="hidden" name="kind" value="image">'
                    . '<input type="hidden" name="page" value="' . zc_e($page) . '">'
                    . '<label>عکس تازه</label><input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" required>'
                    . '<div style="margin-top:12px"><button type="submit">افزودن عکس به پایان صفحه</button></div></form></div>';
            }
        }
    }
}

if ($view === 'dashboard') {
    $counts = [
        'messages' => (int) $pdo->query("SELECT COUNT(*) FROM contact_messages")->fetchColumn(),
        'messages_new' => (int) $pdo->query("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'")->fetchColumn(),
        'quotes' => (int) $pdo->query('SELECT COUNT(*) FROM quote_requests')->fetchColumn(),
        'quotes_new' => (int) $pdo->query("SELECT COUNT(*) FROM quote_requests WHERE status = 'new'")->fetchColumn(),
    ];
    $latestQuotes = $pdo->query('SELECT * FROM quote_requests ORDER BY id DESC LIMIT 5')->fetchAll();
    $latestMessages = $pdo->query('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 5')->fetchAll();

    $body = $nav . '<h1>داشبورد</h1><div class="grid">'
        . '<div class="stat"><b>' . $counts['quotes_new'] . '</b><span>استعلام جدید</span></div>'
        . '<div class="stat"><b>' . $counts['quotes'] . '</b><span>کل استعلام‌ها</span></div>'
        . '<div class="stat"><b>' . $counts['messages_new'] . '</b><span>پیام جدید</span></div>'
        . '<div class="stat"><b>' . $counts['messages'] . '</b><span>کل پیام‌ها</span></div>'
        . '</div><div class="card" style="margin-top:18px"><h2>آخرین استعلام‌ها</h2>';

    if (!$latestQuotes) {
        $body .= '<p class="empty">هنوز استعلامی نیست.</p>';
    } else {
        $body .= '<div class="table-wrap"><table><tbody>';
        foreach ($latestQuotes as $row) {
            $body .= '<tr><td class="rtl-ltr">' . zc_e($row['tracking_code']) . '</td><td>' . zc_e($row['company']) . '</td>'
                . '<td><span class="badge">' . zc_e($quoteStatuses[$row['status']] ?? $row['status']) . '</span></td>'
                . '<td><a href="' . zc_e($base) . '/index.php?view=quote&id=' . (int) $row['id'] . '">بازکردن</a></td></tr>';
        }
        $body .= '</tbody></table></div>';
    }

    $body .= '</div><div class="card"><h2>آخرین پیام‌ها</h2>';
    if (!$latestMessages) {
        $body .= '<p class="empty">هنوز پیامی نیست.</p>';
    } else {
        $body .= '<div class="table-wrap"><table><tbody>';
        foreach ($latestMessages as $row) {
            $body .= '<tr><td>' . zc_e($row['name']) . '</td><td>' . zc_e($row['subject']) . '</td>'
                . '<td><span class="badge">' . zc_e($messageStatuses[$row['status']] ?? $row['status']) . '</span></td>'
                . '<td><a href="' . zc_e($base) . '/index.php?view=message&id=' . (int) $row['id'] . '">بازکردن</a></td></tr>';
        }
        $body .= '</tbody></table></div>';
    }
    $body .= '</div><p class="muted">وضعیت سیستم: PHP ' . zc_e(PHP_VERSION) . ' — دیتابیس SQLite ساخته شد.</p>';
}

zc_layout('پنل مدیریت', $body, $user);
