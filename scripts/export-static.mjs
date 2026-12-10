#!/usr/bin/env node
/**
 * Builds a static copy of the public website for GitHub Pages.
 *
 * GitHub Pages can only serve files, so the server-only parts of the project
 * (admin panel, API routes and the locale middleware) are moved aside for the
 * duration of the build and put back afterwards — even when the build fails.
 * Everything that is rendered from the database is enumerated at build time
 * (see generateStaticParams) and baked into HTML.
 *
 * Usage:
 *   NEXT_PUBLIC_BASE_PATH="/zouchan" NEXT_PUBLIC_SITE_URL="https://user.github.io" \
 *     npm run export:pages
 *
 * Output: ./out (upload that directory to Pages).
 */
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, rm, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backupRoot = path.join(root, ".static-backup");
const movedRoot = path.join(backupRoot, "moved");
const filesRoot = path.join(backupRoot, "files");
const manifestPath = path.join(backupRoot, "manifest.json");
const outDir = path.join(root, "out");

/** Server-only sources that must not exist in a static export. */
const MOVES = ["src/app/admin", "src/app/api", "src/middleware.ts"];

/** Request-time APIs that static hosting cannot provide. */
const PATCHES = [
  { file: "src/app/[locale]/layout.tsx", find: 'export const dynamic = "force-dynamic";\n', replace: "" },
  {
    file: "src/app/sitemap.ts",
    find: 'export const dynamic = "force-dynamic";\n',
    replace: 'export const dynamic = "force-static";\n',
  },
  {
    file: "src/app/robots.ts",
    find: "export default function robots(): MetadataRoute.Robots {",
    replace: 'export const dynamic = "force-static";\n\nexport default function robots(): MetadataRoute.Robots {',
  },
];

function normaliseBasePath(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed || trimmed === "/") return "";
  return `/${trimmed.replace(/^\/+/, "").replace(/\/+$/, "")}`;
}

const basePath = normaliseBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

async function readManifest() {
  try {
    return JSON.parse(await readFile(manifestPath, "utf8"));
  } catch {
    return null;
  }
}

/** Puts every moved or patched file back where it belongs. */
async function restore() {
  const manifest = await readManifest();
  if (!manifest) {
    await rm(backupRoot, { recursive: true, force: true });
    return;
  }

  for (const rel of manifest.patched ?? []) {
    const saved = path.join(filesRoot, rel);
    if (existsSync(saved)) await copyFile(saved, path.join(root, rel));
  }

  for (const rel of manifest.moved ?? []) {
    const from = path.join(movedRoot, rel);
    const to = path.join(root, rel);
    if (!existsSync(from)) continue;
    await rm(to, { recursive: true, force: true });
    await mkdir(path.dirname(to), { recursive: true });
    await rename(from, to);
  }

  await rm(backupRoot, { recursive: true, force: true });
}

async function isolate() {
  await mkdir(backupRoot, { recursive: true });
  const manifest = { moved: [], patched: [] };

  for (const rel of MOVES) {
    const from = path.join(root, rel);
    if (!existsSync(from)) continue;
    const to = path.join(movedRoot, rel);
    await mkdir(path.dirname(to), { recursive: true });
    await rename(from, to);
    manifest.moved.push(rel);
    console.log(`  moved aside   ${rel}`);
  }

  for (const patch of PATCHES) {
    const target = path.join(root, patch.file);
    const source = await readFile(target, "utf8");
    if (!source.includes(patch.find)) {
      throw new Error(`Cannot patch ${patch.file}: expected to find ${JSON.stringify(patch.find)}`);
    }
    const saved = path.join(filesRoot, patch.file);
    await mkdir(path.dirname(saved), { recursive: true });
    await copyFile(target, saved);
    manifest.patched.push(patch.file);
    await writeFile(target, source.replace(patch.find, patch.replace), "utf8");
    console.log(`  patched       ${patch.file}`);
  }

  // Written last: a crash before this point leaves the tree untouched.
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
}

function runBuild() {
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(nextBin)) {
    console.error("next is not installed — run npm install first.");
    return 1;
  }
  console.log(`\nBuilding static export${basePath ? ` with base path ${basePath}` : ""} …\n`);
  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      ZOUCHAN_STATIC_EXPORT: "1",
      NEXT_PUBLIC_BASE_PATH: basePath,
    },
  });
  return result.status ?? 1;
}

/**
 * The static export has one root layout, so Next.js writes lang="fa-IR" dir="rtl"
 * on every page. The page itself corrects this with a small script, but the raw
 * HTML would still be Persian for /en/ and /tr/ until that script runs. Rewrite
 * the <html> tag of each page from its folder, so English and Turkish are left
 * to right from the first byte and without JavaScript.
 */
const DOCUMENT_LOCALES = {
  fa: { lang: "fa", dir: "rtl" },
  en: { lang: "en", dir: "ltr" },
  tr: { lang: "tr", dir: "ltr" },
};

async function fixDocumentLocale(dir, prefix = "") {
  let changed = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "_next") continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      changed += await fixDocumentLocale(full, rel);
      continue;
    }
    if (!entry.name.endsWith(".html")) continue;

    const top = rel.split("/")[0];
    const locale = DOCUMENT_LOCALES[top];
    if (!locale) continue;

    const html = await readFile(full, "utf8");
    const next = html.replace(/<html\b[^>]*>/, (tag) => {
      let out = tag;
      if (/\slang="[^"]*"/.test(out)) out = out.replace(/\slang="[^"]*"/, ` lang="${locale.lang}"`);
      else out = out.replace(/^<html/, `<html lang="${locale.lang}"`);
      if (/\sdir="[^"]*"/.test(out)) out = out.replace(/\sdir="[^"]*"/, ` dir="${locale.dir}"`);
      else out = out.replace(/^<html/, `<html dir="${locale.dir}"`);
      return out;
    });
    if (next !== html) {
      await writeFile(full, next, "utf8");
      changed += 1;
    }
  }
  return changed;
}

async function countHtml(dir) {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += await countHtml(path.join(dir, entry.name));
    else if (entry.name.endsWith(".html")) total += 1;
  }
  return total;
}

async function main() {
  // Recover from an interrupted previous run before touching anything.
  await restore();

  await isolate();
  let status = 1;
  try {
    status = runBuild();
  } finally {
    await restore();
    console.log("\nSources restored.");
  }

  if (status !== 0) {
    console.error("Static export failed — see the build output above.");
    process.exit(status);
  }

  if (!existsSync(outDir)) {
    console.error("Build finished but no out/ directory was produced.");
    process.exit(1);
  }

  // GitHub Pages serves through Jekyll unless this marker exists, and Jekyll
  // ignores the _next directory that holds all scripts and styles.
  await writeFile(path.join(outDir, ".nojekyll"), "");
  const relocalised = await fixDocumentLocale(outDir);
  const pages = await countHtml(outDir);
  console.log(`Document language fixed on ${relocalised} locale pages.`);
  console.log(`Static export ready: out/ (${pages} HTML pages, base path "${basePath || "/"}")`);
}

main().catch(async (error) => {
  console.error(error);
  try {
    await restore();
  } catch {
    /* restore already attempted */
  }
  process.exit(1);
});
