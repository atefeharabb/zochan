#!/usr/bin/env node
/**
 * Builds the zip-less deployable folder for plain cPanel hosting.
 *
 * Output: ./out — the whole website as static HTML plus a small PHP backend:
 *   out/index.html, out/fa/…, out/_next/…   the site (no Node.js needed)
 *   out/api.php                            contact + quote form endpoint
 *   out/admin/                             PHP admin panel (creates its own tables)
 *   out/data/                              SQLite database + private uploads (denied by .htaccess)
 *
 * Usage:  node scripts/build-host-php.mjs
 */
import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "out");
const phpDir = path.join(root, "hosting", "php");

const SITE_URL = process.env.SITE_URL?.trim() || "https://zouchan.com";

async function countHtml(dir) {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "_next") continue;
    if (entry.isDirectory()) total += await countHtml(path.join(dir, entry.name));
    else if (entry.name.endsWith(".html")) total += 1;
  }
  return total;
}

async function main() {
  console.log(`Building the static site for ${SITE_URL} …`);

  const exportScript = path.join(root, "scripts", "export-static.mjs");
  const build = spawnSync(process.execPath, [exportScript], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      ZOUCHAN_STATIC_EXPORT: "1",
      NEXT_PUBLIC_BACKEND: "php",
      NEXT_PUBLIC_BASE_PATH: "",
      NEXT_PUBLIC_SITE_URL: SITE_URL,
      SITE_URL,
    },
  });

  if (build.status !== 0) {
    console.error("Static export failed.");
    process.exit(build.status ?? 1);
  }

  // Copy the PHP backend over the static output.
  await cp(path.join(phpDir, "api.php"), path.join(outDir, "api.php"));
  await cp(path.join(phpDir, ".htaccess"), path.join(outDir, ".htaccess"));
  await cp(path.join(phpDir, "inc"), path.join(outDir, "inc"), { recursive: true });
  await cp(path.join(phpDir, "admin"), path.join(outDir, "admin"), { recursive: true });

  const dataDir = path.join(outDir, "data");
  await mkdir(dataDir, { recursive: true });
  await cp(path.join(phpDir, "data", ".htaccess"), path.join(dataDir, ".htaccess"));
  await writeFile(path.join(dataDir, ".gitkeep"), "");

  const pages = await countHtml(outDir);
  const hasApi = (await stat(path.join(outDir, "api.php"))).isFile();
  const hasAdmin = (await stat(path.join(outDir, "admin", "index.php"))).isFile();

  console.log("");
  console.log(`Ready: out/ (${pages} HTML pages)`);
  console.log(`PHP backend: api.php ${hasApi ? "ok" : "MISSING"}, admin/index.php ${hasAdmin ? "ok" : "MISSING"}`);
  console.log("Upload the contents of out/ into public_html on cPanel.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
