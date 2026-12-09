<?php
/** Download one private quote attachment. Admin panel users only. */
declare(strict_types=1);

require __DIR__ . '/../inc/backend.php';

zc_session_start();
$user = zc_user();
if (!$user) {
    header('Location: index.php');
    exit;
}

$id = (int) ($_GET['id'] ?? 0);
$stmt = zc_db()->prepare('SELECT * FROM quote_attachments WHERE id = ?');
$stmt->execute([$id]);
$file = $stmt->fetch();

if (!$file) {
    http_response_code(404);
    exit('Not found');
}

$path = __DIR__ . '/../data/private/quotes/' . basename((string) $file['stored_name']);
if (!is_file($path)) {
    http_response_code(404);
    exit('Not found');
}

header('Content-Type: ' . $file['mime']);
header('Content-Length: ' . filesize($path));
header('Content-Disposition: attachment; filename="' . str_replace('"', '', (string) $file['filename']) . '"');
header('X-Content-Type-Options: nosniff');
readfile($path);
