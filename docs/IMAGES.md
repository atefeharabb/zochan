# Photography: pipeline and usage map

All imagery on this website is **real company photography** from `D:\zouchan\عکس`. No AI-generated or stock images are used, and no photo is captioned as something it is not.

## Source folders

| Folder | Files | Content |
| --- | --- | --- |
| `تولید` | 7 JPG + 1 TIF | Melting, pouring, continuous casting line, cast bar on rollers |
| `محصولات` | 7 JPG + 4 TIF | Brass billets, round bars, hollow sections, tube stacks, machined components |
| `زیرساخت ها` | 1 JPG + 2 TIF | Production hall, off-gas ducting and filtration |
| `کنترل کیفیت` | 1 JPG | Operator at the electrical/instrumentation control panel |
| `نمایشگاه` | 10 JPG | Zouchan stands at Iran Metafo 2015 and 2025, team, brand wall, roll-ups |
| `افتخارات`, `درباره ما` | — | Empty at the time of build; no images invented to fill them |

Original files are **never modified or deleted**. Only derivatives are written to `public/media/`.

## Conversion pipeline

```bash
npm run media:build
```

`scripts/build-media.mjs` reads the source folder, detects orientation and dominant colour, and writes responsive WebP variants:

```
public/media/<category>/<slug>-480.webp
public/media/<category>/<slug>-960.webp
public/media/<category>/<slug>-1600.webp
public/media/<category>/<slug>-2000.webp   (hero images only)
```

Output: 34 images, ~11 MB total (down from ~200 MB of TIFF/JPEG originals). A manifest is generated at `src/content/media.generated.json` with dimensions, aspect ratio, dominant colour and the variant list. `src/content/media.ts` adds the trilingual alt text and captions.

Component usage:

- `Picture` renders `<picture>` with `srcSet`, explicit width/height (no layout shift) and lazy loading by default.
- `CoverImage` uses the same sources for full-bleed section imagery.
- `priority` is set only on the hero image of each page.

## Usage map

| Category / key | Primary placement |
| --- | --- |
| **production/twin-stream-pour** | Homepage hero (two molten streams into continuous casting moulds) |
| production/molten-bath | Technology page — melting section |
| production/ingot-mould-sparks | Technology page — casting section |
| production/ladle-pour | Technology page — metal transfer |
| production/crucible-pour | Homepage gallery, technology page |
| production/continuous-casting-operator | Homepage gallery, technology page, gallery |
| production/melt-degassing | Technology page — alloying |
| production/cast-bar-rollers | Technology page hero, article cover (continuous casting) |
| **infrastructure/foundry-hall-wide** | About page hero; homepage “company introduction” editorial block |
| infrastructure/foundry-hall | About page — equipment section |
| infrastructure/off-gas-ducting | Homepage gallery, gallery, infrastructure/capability sections |
| **products/brass-billets** | Products page hero; Brass Alloys product card and detail |
| products/brass-round-bars | Bronze Alloys product image; gallery |
| products/components-still-life | Aluminium Bronze product image; gallery |
| products/tube-stack | Copper Alloy Profiles product image |
| products/brass-rods-bundle | Brass Wire product image |
| products/hollow-sections-bundle | Gallery, catalogue supporting imagery |
| products/section-racks | Gallery, plant capability block |
| products/bar-racks-dark | Gallery, catalogue supporting imagery |
| products/tubes-blue | Homepage gallery; Open Graph default image |
| products/tubes-blue-detail | Gallery lightbox detail |
| products/tubes-red | Article cover (copper alloys introduction); homepage gallery |
| products/tubes-red-detail | Gallery lightbox detail |
| **quality/control-panel** | Quality page hero; article cover (quality control) |
| **exhibition/stand-wide** | Exhibitions page hero |
| exhibition/metafo-2025-team | Exhibitions page — Iran Metafo 2025 block |
| exhibition/metafo-2025-stand | Homepage gallery; exhibitions archive; social sharing |
| exhibition/metafo-2025-directors | Exhibitions archive |
| exhibition/metafo-2015-stand | Exhibitions archive (historical) |
| exhibition/metafo-2015-team | Exhibitions archive (historical) |
| exhibition/metafo-2015-meeting | Exhibitions archive (historical) |
| exhibition/team-brandwall | Exhibitions archive, brand section |
| exhibition/brand-rollup | Exhibitions archive, brand identity |
| exhibition/brand-pattern | Exhibitions archive, brand identity |

The ten images in the homepage/gallery seed, in order: production hall wide, twin-stream pour, casting operator, cast bar rollers, molten bath, ladle pour, brass billets, section racks, control panel, off-gas ducting. Reorder them in **Admin → Gallery**.

## Alt text and captions

Alt text states what the photograph shows, in Persian, English and Turkish. Examples:

- `production/twin-stream-pour` — “Two molten alloy streams pouring into continuous casting moulds” / “دو جریان مذاب در حال ریختن به قالب‌های ریخته‌گری مداوم”.
- `quality/control-panel` — “Operator monitoring the electrical and instrumentation panel of the casting line”.

Captions are shorter and used in the lightbox. Both are editable from **Admin → Media library**.

## Adding new photographs

1. Drop the originals into the matching folder under `عکس` (create `certificates` or `general` if needed).
2. Add an entry to `COPY` in `src/content/media.ts` with alt text and caption in all three languages.
3. Run `npm run media:build`.
4. Import in the console: **Media library → Upload** (for one-offs) or re-run `npm run db:seed` to register the new generated files.

Guidelines:

- Prefer daylight or well-lit production shots; skip blurry, duplicated or unrelated frames.
- Never present a stock or generated image as the plant. If stock is ever used for an abstract background, label it in the admin metadata and keep it out of the “plant” gallery.
- Certificates are photographed or scanned only when the original document exists.
