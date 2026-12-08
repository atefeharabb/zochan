/**
 * Generates web-ready WebP derivatives from the company's original photographs.
 *
 *   source : ./عکس  (originals are never modified)
 *   output : ./public/media/{category}/{slug}-{width}.webp
 *   manifest: ./src/content/media.generated.json
 *
 * Run with: npm run media:build
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const SOURCE_DIR = path.join(root, "عکس");
const OUT_DIR = path.join(root, "public", "media");
const MANIFEST = path.join(root, "src", "content", "media.generated.json");

const WIDTHS = [480, 960, 1600];
const HERO_WIDTHS = [960, 1600, 2000];

/** Original file -> stable web slug + category. */
const MAP = {
  "تولید/1.jpg": ["production", "molten-bath"],
  "تولید/10.jpg": ["production", "ingot-mould-sparks"],
  "تولید/2.jpg": ["production", "ladle-pour"],
  "تولید/3.jpg": ["production", "crucible-pour"],
  "تولید/5.jpg": ["production", "twin-stream-pour"],
  "تولید/8.jpg": ["production", "continuous-casting-operator"],
  "تولید/9.jpg": ["production", "melt-degassing"],
  "تولید/_MG_2496.TIF": ["production", "cast-bar-rollers"],
  "زیرساخت ها/27.jpg": ["infrastructure", "off-gas-ducting"],
  "زیرساخت ها/_MG_2561.TIF": ["infrastructure", "foundry-hall-wide"],
  "زیرساخت ها/_MG_2566.TIF": ["infrastructure", "foundry-hall"],
  "محصولات/16.jpg": ["products", "brass-billets"],
  "محصولات/17.jpg": ["products", "brass-round-bars"],
  "محصولات/19.jpg": ["products", "hollow-sections-bundle"],
  "محصولات/20.jpg": ["products", "section-racks"],
  "محصولات/23.jpg": ["products", "brass-rods-bundle"],
  "محصولات/25.jpg": ["products", "tube-stack"],
  "محصولات/26.jpg": ["products", "bar-racks-dark"],
  "محصولات/_MG_2532.TIF": ["products", "tubes-blue"],
  "محصولات/_MG_2535.TIF": ["products", "tubes-blue-detail"],
  "محصولات/_MG_2672.TIF": ["products", "tubes-red"],
  "محصولات/_MG_2678.TIF": ["products", "tubes-red-detail"],
  "محصولات/_MG_2967 (1).TIF": ["products", "components-still-life"],
  "نمایشگاه/IMG_20151119_090039.jpg": ["exhibition", "metafo-2015-stand"],
  "نمایشگاه/IMG_20151119_154156.jpg": ["exhibition", "metafo-2015-team"],
  "نمایشگاه/IMG_20151119_154423.jpg": ["exhibition", "metafo-2015-meeting"],
  "نمایشگاه/IMG_20251121_161246.jpg": ["exhibition", "metafo-2025-team"],
  "نمایشگاه/IMG_20251122_163756.jpg": ["exhibition", "metafo-2025-directors"],
  "نمایشگاه/IMG_20251122_163800.jpg": ["exhibition", "metafo-2025-stand"],
  "نمایشگاه/photo_2026-11-30_12-44-46.jpg": ["exhibition", "stand-wide"],
  "نمایشگاه/photo_2026-11-30_12-49-32.jpg": ["exhibition", "team-brandwall"],
  "نمایشگاه/photo_2026-11-30_12-53-40.jpg": ["exhibition", "brand-rollup"],
  "نمایشگاه/photo_2026-11-30_12-57-41.jpg": ["exhibition", "brand-pattern"],
  "کنترل کیفیت/14.jpg": ["quality", "control-panel"],
};

const HERO_SLUGS = new Set(["twin-stream-pour", "cast-bar-rollers", "tubes-blue", "components-still-life"]);

const manifest = {};

function ensure(p) {
  fs.mkdirSync(p, { recursive: true });
}

const entries = fs.existsSync(SOURCE_DIR)
  ? Object.keys(MAP).filter((rel) => fs.existsSync(path.join(SOURCE_DIR, rel)))
  : [];

if (entries.length === 0) {
  console.log("No source images found at", SOURCE_DIR, "— keeping existing manifest.");
  process.exit(0);
}

for (const rel of entries) {
  const [category, slug] = MAP[rel];
  const input = path.join(SOURCE_DIR, rel);
  const outDir = path.join(OUT_DIR, category);
  ensure(outDir);

  const image = sharp(input, { limitInputPixels: 250_000_000 }).rotate().flatten({ background: "#0f172a" });
  const meta = await image.metadata();
  const nativeWidth = meta.width || 1600;
  const nativeHeight = meta.height || 1000;

  const widths = [...new Set([...(HERO_SLUGS.has(slug) ? HERO_WIDTHS : WIDTHS)])].filter(
    (w) => w <= nativeWidth * 1.05
  );
  if (!widths.length) widths.push(Math.min(nativeWidth, 960));
  widths.sort((a, b) => a - b);

  const sources = [];
  for (const width of widths) {
    const filename = `${slug}-${width}.webp`;
    await sharp(input, { limitInputPixels: 250_000_000 })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: width >= 1600 ? 82 : 80, effort: 5 })
      .toFile(path.join(outDir, filename));
    const s = fs.statSync(path.join(outDir, filename));
    sources.push({ width, path: `/media/${category}/${filename}`, bytes: s.size });
  }

  const stats = await sharp(input, { limitInputPixels: 250_000_000 }).rotate().resize(64, 64, { fit: "inside" }).stats();
  const { r, g, b } = stats.dominant;
  const color = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

  manifest[`${category}/${slug}`] = {
    category,
    slug,
    aspect: +(nativeWidth / nativeHeight).toFixed(3),
    width: nativeWidth,
    height: nativeHeight,
    color,
    sources,
  };
  console.log("built", category, slug, widths.join(","));
}

ensure(path.dirname(MANIFEST));
fs.writeFileSync(
  MANIFEST,
  JSON.stringify({ generatedAt: new Date().toISOString(), images: manifest }, null, 2)
);
console.log(`\n${Object.keys(manifest).length} images -> ${path.relative(root, OUT_DIR)}`);
