<?php
/**
 * Form endpoint for the static site.
 *
 *   POST /api.php?action=contact   JSON body
 *   POST /api.php?action=quote     multipart form (optional attachments)
 *
 * Everything is stored in data/zouchan.sqlite, which is created automatically.
 * The files are read in the PHP admin panel at /admin/.
 */
declare(strict_types=1);

require_once __DIR__ . '/inc/backend.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function fail(string $error, int $status = 400): never
{
    http_response_code($status);
    echo json_encode(['ok' => false, 'error' => $error], JSON_UNESCAPED_UNICODE);
    exit;
}

// The public page reads its text and image changes from here.
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && ($_GET['action'] ?? '') === 'content') {
    $page = (string) ($_GET['page'] ?? '');
    $file = zc_page_source($page);
    if ($file === null) {
        fail('unknown_page', 404);
    }

    // A saved change for "*fa" applies to every page of that language.
    $shared = '*' . substr($page, 0, 2);

    try {
        $stmt = zc_db()->prepare(
            'SELECT id, page, kind, original, value, hidden FROM site_content WHERE page = ? OR page = ? ORDER BY id'
        );
        $stmt->execute([$page, $shared]);
        $rows = $stmt->fetchAll();
    } catch (Throwable $error) {
        fail('db_unavailable', 500);
    }

    $items = [];
    $blocks = [];
    foreach ($rows as $row) {
        if ($row['kind'] === 'block' || $row['kind'] === 'block_image') {
            // Blocks belong to one page, so a shared row never becomes a block.
            if ($row['page'] !== $page) {
                continue;
            }
            if ((int) $row['hidden'] !== 1 && trim((string) $row['value']) !== '') {
                $blocks[] = $row['kind'] === 'block_image'
                    ? ['id' => (int) $row['id'], 'type' => 'image', 'src' => (string) $row['value']]
                    : ['id' => (int) $row['id'], 'type' => 'text', 'text' => (string) $row['value']];
            }
            continue;
        }
        $items[] = [
            'kind' => (string) $row['kind'],
            'original' => (string) $row['original'],
            'value' => (string) $row['value'],
            'hidden' => (int) $row['hidden'],
            'scope' => isset($row['page'][0]) && $row['page'][0] === '*' ? 'all' : 'page',
        ];
    }

    header('Cache-Control: public, max-age=30');
    echo json_encode(['ok' => true, 'items' => $items, 'blocks' => $blocks], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    fail('method_not_allowed', 405);
}

// Only accept posts from this site.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    $siteHost = preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '');
    if ($originHost && $siteHost && strcasecmp((string) $originHost, (string) $siteHost) !== 0) {
        fail('forbidden_origin', 403);
    }
}

$action = (string) ($_GET['action'] ?? '');

try {
    $pdo = zc_db();
} catch (Throwable $error) {
    fail('db_unavailable', 500);
}

if ($action === 'contact') {
    $raw = file_get_contents('php://input') ?: '';
    $payload = json_decode($raw, true);
    if (!is_array($payload)) {
        fail('invalid_body');
    }

    if (!zc_rate_limit('contact', 5, 600)) {
        fail('rate_limited', 429);
    }

    $name = zc_clean($payload['name'] ?? '', 120);
    $company = zc_clean($payload['company'] ?? '', 160);
    $email = zc_clean($payload['email'] ?? '', 200);
    $phone = zc_clean($payload['phone'] ?? '', 40);
    $country = zc_clean($payload['country'] ?? '', 80);
    $subject = zc_clean($payload['subject'] ?? '', 200);
    $message = zc_clean($payload['message'] ?? '', 5000);
    $locale = in_array(($payload['locale'] ?? 'en'), ['fa', 'en', 'tr'], true) ? $payload['locale'] : 'en';
    $type = in_array(($payload['type'] ?? 'contact'), ['contact', 'cooperation', 'agency', 'career'], true)
        ? $payload['type']
        : 'contact';

    $issues = [];
    if (mb_strlen($name) < 2) {
        $issues['name'] = 'required';
    }
    if (!zc_valid_email($email)) {
        $issues['email'] = 'invalid_email';
    }
    if (mb_strlen($subject) < 2) {
        $issues['subject'] = 'required';
    }
    if (mb_strlen($message) < 10) {
        $issues['message'] = 'too_short';
    }
    if (empty($payload['consent'])) {
        $issues['consent'] = 'required';
    }
    if ($issues) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'validation', 'issues' => $issues], JSON_UNESCAPED_UNICODE);
        exit;
    }

    try {
        $pdo->prepare(
            'INSERT INTO contact_messages (type, name, company, email, phone, country, subject, message, locale, ip)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $type,
            $name,
            $company !== '' ? $company : null,
            mb_strtolower($email),
            $phone !== '' ? $phone : null,
            $country !== '' ? $country : null,
            $subject,
            $message,
            $locale,
            zc_client_ip(),
        ]);
    } catch (Throwable $error) {
        fail('server_error', 500);
    }

    echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'quote') {
    if (!zc_rate_limit('quote', 5, 900)) {
        fail('rate_limited', 429);
    }

    $field = static fn (string $key, int $max): string => zc_clean($_POST[$key] ?? '', $max);

    $locale = in_array(($_POST['locale'] ?? 'en'), ['fa', 'en', 'tr'], true) ? $_POST['locale'] : 'en';
    $fullName = $field('fullName', 120);
    $company = $field('company', 160);
    $email = $field('email', 200);
    $phone = $field('phone', 40);
    $country = $field('country', 80);
    $productName = $field('productName', 160);
    $quantity = $field('quantity', 60);

    $issues = [];
    if (mb_strlen($fullName) < 2) {
        $issues['fullName'] = 'required';
    }
    if (mb_strlen($company) < 2) {
        $issues['company'] = 'required';
    }
    if (!zc_valid_email($email)) {
        $issues['email'] = 'invalid_email';
    }
    if (mb_strlen($phone) < 5) {
        $issues['phone'] = 'invalid_phone';
    }
    if (mb_strlen($country) < 2) {
        $issues['country'] = 'required';
    }
    if ($quantity === '') {
        $issues['quantity'] = 'required';
    }
    if (($_POST['consent'] ?? '') !== 'true') {
        $issues['consent'] = 'required';
    }
    if ($productName === '') {
        $issues['productName'] = 'required';
    }
    if ($issues) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'validation', 'issues' => $issues], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $uploads = [];
    // A single file arrives as strings, several files as arrays.
    $files = $_FILES['attachments'] ?? null;
    if ($files && !is_array($files['name'])) {
        foreach (['name', 'type', 'tmp_name', 'error', 'size'] as $key) {
            $files[$key] = [$files[$key]];
        }
    }
    if ($files && is_array($files['name'])) {
        $count = count($files['name']);
        if ($count > ZC_MAX_UPLOADS) {
            fail('too_many_files', 422);
        }
        $allowed = [
            'application/pdf' => 'pdf',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        $uploadDir = __DIR__ . '/data/private/quotes';
        if (!is_dir($uploadDir) && !@mkdir($uploadDir, 0775, true) && !is_dir($uploadDir)) {
            fail('server_error', 500);
        }

        for ($i = 0; $i < $count; $i++) {
            if ((int) $files['error'][$i] !== UPLOAD_ERR_OK) {
                if ((int) $files['error'][$i] === UPLOAD_ERR_INI_SIZE || (int) $files['error'][$i] === UPLOAD_ERR_FORM_SIZE) {
                    fail('file_too_large', 422);
                }
                continue;
            }
            if ((int) $files['size'][$i] > ZC_MAX_UPLOAD) {
                fail('file_too_large', 422);
            }
            $tmp = (string) $files['tmp_name'][$i];
            $mime = (string) (function_exists('mime_content_type') ? mime_content_type($tmp) : ($files['type'][$i] ?? ''));
            if (!isset($allowed[$mime])) {
                fail('file_type', 422);
            }
            $extension = $allowed[$mime];
            $storedName = bin2hex(random_bytes(16)) . '.' . $extension;
            $target = $uploadDir . '/' . $storedName;
            if (!move_uploaded_file($tmp, $target)) {
                fail('server_error', 500);
            }
            $uploads[] = [
                'filename' => zc_clean($files['name'][$i], 180) ?: ('attachment.' . $extension),
                'stored_name' => $storedName,
                'mime' => $mime,
                'size' => (int) $files['size'][$i],
            ];
        }
    }

    try {
        $pdo->beginTransaction();
        $tracking = zc_tracking_code();
        $pdo->prepare(
            'INSERT INTO quote_requests
             (tracking_code, locale, full_name, company, email, phone, country, product_name,
              alloy_grade, shape, diameter, length, quantity, unit, requirements, ip)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $tracking,
            $locale,
            $fullName,
            $company,
            mb_strtolower($email),
            $phone,
            $country,
            $productName,
            $field('alloyGrade', 120),
            $field('shape', 40),
            $field('diameter', 40),
            $field('length', 40),
            $quantity,
            $field('unit', 20),
            $field('requirements', 5000),
            zc_client_ip(),
        ]);
        $quoteId = (int) $pdo->lastInsertId();

        $insertFile = $pdo->prepare(
            'INSERT INTO quote_attachments (quote_id, filename, stored_name, mime, size) VALUES (?, ?, ?, ?, ?)'
        );
        foreach ($uploads as $upload) {
            $insertFile->execute([$quoteId, $upload['filename'], $upload['stored_name'], $upload['mime'], $upload['size']]);
        }
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        fail('server_error', 500);
    }

    echo json_encode(['ok' => true, 'trackingCode' => $tracking], JSON_UNESCAPED_UNICODE);
    exit;
}

fail('unknown_action', 404);
