<?php
/**
 * Visual editor: shows the real site in a frame and lets the manager change
 * any text or picture directly on the page.
 */
declare(strict_types=1);

require_once __DIR__ . '/../inc/backend.php';

zc_session_start();
$user = zc_user();
if ($user === null) {
    header('Location: index.php');
    exit;
}

$canWrite = in_array($user['role'], ['admin', 'manager', 'editor'], true);
$pages = zc_site_pages();

$page = (string) ($_GET['page'] ?? '');
if (zc_page_source($page) === null) {
    $page = (string) ($pages['fa'][0] ?? '');
}
$lang = substr($page, 0, 2);

$base = rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/index.php'), '/');
$siteUrl = '../' . $page;
$scriptVersion = (string) @filemtime(__DIR__ . '/editor.js');
$js = static fn ($value): string => (string) json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>ویرایش صفحه | پنل مدیریت ذوچن</title>
<style>
  html { height: 100%; }
  body { margin: 0; display: flex; flex-direction: column; height: 100%; height: 100dvh; background: #eef1f5; color: #16212e; font-family: Vazirmatn, Tahoma, "Segoe UI", sans-serif; font-size: 14px; }
  .bar { display: flex; flex: 0 0 auto; flex-wrap: wrap; gap: 10px 16px; align-items: center; padding: 10px 16px; background: #0d1f33; color: #dfe7f0; }
  .bar a { color: #fff; text-decoration: none; font-size: 13px; white-space: nowrap; }
  .bar a:hover { text-decoration: underline; }
  .bar form { margin: 0; min-width: 0; }
  .bar select { font: inherit; font-size: 13px; padding: 7px 10px; border-radius: 8px; border: 1px solid #34455c; background: #132a44; color: #fff; width: 260px; max-width: 100%; }
  .bar .help { flex: 1; min-width: 220px; font-size: 12.5px; color: #a9b7c8; }
  .bar .badge { font-size: 11.5px; padding: 3px 9px; border-radius: 99px; background: #1d3a5a; color: #cfe0f2; white-space: nowrap; }
  .bar .badge.edit { background: #b06a2c; color: #fff; }
  .frame-wrap { position: relative; flex: 1 1 auto; min-height: 0; background: #fff; }
  iframe { display: block; width: 100%; height: 100%; border: 0; background: #fff; }
  .loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 20px; text-align: center; color: #6b7a8c; background: #fff; }
  @media (max-width: 720px) {
    .bar { padding: 8px 10px; gap: 8px 10px; }
    .bar .help { display: none; }
    .bar form { flex: 1 1 100%; order: 3; }
    .bar select { width: 100%; }
    .bar .badge { margin-inline-start: auto; }
  }
</style>
</head>
<body>
<div class="bar">
  <a href="<?= htmlspecialchars($base, ENT_QUOTES) ?>/index.php?view=content">‹ فهرست صفحه‌ها</a>
  <form method="get" action="editor.php" style="margin:0">
    <select name="page" onchange="this.form.submit()">
      <?php foreach ($pages as $code => $list): ?>
        <optgroup label="<?= htmlspecialchars($code, ENT_QUOTES) ?>">
          <?php foreach ($list as $item): ?>
            <option value="<?= htmlspecialchars($item, ENT_QUOTES) ?>"<?= $item === $page ? ' selected' : '' ?>><?= htmlspecialchars(zc_page_label($item), ENT_QUOTES) ?></option>
          <?php endforeach; ?>
        </optgroup>
      <?php endforeach; ?>
    </select>
  </form>
  <span class="help">موس را روی هر متن یا عکس ببرید و «ویرایش» را بزنید. تغییرها فوراً روی سایت ذخیره می‌شوند.</span>
  <span class="badge<?= $canWrite ? ' edit' : '' ?>"><?= $canWrite ? 'حالت ویرایش' : 'فقط مشاهده' ?></span>
  <a href="<?= htmlspecialchars($siteUrl, ENT_QUOTES) ?>" target="_blank" rel="noopener">دیدن سایت ↗</a>
</div>
<div class="frame-wrap">
  <div class="loading" id="loading">در حال بازکردن صفحه…</div>
  <iframe id="site" title="پیش‌نمایش سایت" src="<?= htmlspecialchars($siteUrl, ENT_QUOTES) ?>"></iframe>
</div>
<script>
(function () {
  var frame = document.getElementById("site");
  var loading = document.getElementById("loading");
  var cfg = {
    page: <?= $js($page) ?>,
    lang: <?= $js($lang) ?>,
    csrf: <?= $js(zc_csrf_token()) ?>,
    saveUrl: <?= $js($base . '/save.php') ?>,
    contentUrl: <?= $js($base . '/../api.php') ?>,
    canWrite: <?= $canWrite ? 'true' : 'false' ?>,
    scriptUrl: <?= $js($base . '/editor.js?v=' . rawurlencode($scriptVersion !== false ? $scriptVersion : '1')) ?>
  };

  frame.addEventListener("load", function () {
    if (loading) { loading.style.display = "none"; }
    try {
      var doc = frame.contentDocument;
      if (!doc || !doc.body) { return; }
      frame.contentWindow.ZC_EDITOR = cfg;
      var tag = doc.createElement("script");
      tag.src = cfg.scriptUrl;
      doc.body.appendChild(tag);
    } catch (error) {
      if (loading) {
        loading.textContent = "صفحهٔ سایت باز نشد. آدرس پنل و سایت باید روی یک دامنه باشند.";
        loading.style.display = "flex";
      }
    }
  });
})();
</script>
</body>
</html>
