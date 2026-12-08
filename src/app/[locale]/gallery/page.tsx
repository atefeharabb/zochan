import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { getMedia, media, MEDIA_CATEGORIES, srcSet, tryGetMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { GalleryGrid, type GalleryImage } from "@/components/gallery/GalleryGrid";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.galleryTitle,
    description: dict.gallery.lead,
    path: "/gallery",
    image: "/media/exhibition/metafo-2025-stand-1600.webp",
  });
}

type MediaRow = {
  id: string;
  path: string;
  variants: string | null;
  width: number | null;
  height: number | null;
  altFa: string | null;
  altEn: string | null;
  altTr: string | null;
  category: string;
};

function toGalleryImage(row: MediaRow, locale: Locale, caption?: string | null): GalleryImage {
  const alt = (locale === "fa" ? row.altFa : locale === "tr" ? row.altTr : row.altEn) || row.altEn || "";
  const registered = tryGetMedia(row.path);

  if (row.variants) {
    try {
      const variants = JSON.parse(row.variants) as { width: number; path: string }[];
      if (Array.isArray(variants) && variants.length) {
        const sorted = [...variants].sort((a, b) => a.width - b.width);
        return {
          id: row.id,
          src: sorted[sorted.length - 1].path,
          srcSet: sorted.map((variant) => `${variant.path} ${variant.width}w`).join(", "),
          width: row.width ?? 1600,
          height: row.height ?? 1000,
          alt,
          caption: caption ?? undefined,
          category: row.category,
          color: registered?.color,
        };
      }
    } catch {
      /* fall through */
    }
  }

  if (registered) {
    return {
      id: row.id,
      src: registered.sources[registered.sources.length - 1].path,
      srcSet: srcSet(registered),
      width: registered.width,
      height: registered.height,
      alt: alt || registered.alt[locale],
      caption: caption ?? registered.caption[locale],
      category: row.category,
      color: registered.color,
    };
  }

  return {
    id: row.id,
    src: row.path,
    width: row.width ?? 1600,
    height: row.height ?? 1000,
    alt,
    caption: caption ?? undefined,
    category: row.category,
  };
}

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  let images: GalleryImage[] = [];

  try {
    const gallery = await prisma.gallery.findFirst({
      where: { slug: "plant", isActive: true },
      include: {
        items: {
          include: { media: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    });
    if (gallery && gallery.items.length) {
      images = gallery.items.map((item) =>
        toGalleryImage(item.media, locale, item.captionFa && locale === "fa" ? item.captionFa : undefined)
      );
    }
  } catch {
    images = [];
  }

  if (images.length === 0) {
    images = Object.values(media).map((entry) => ({
      id: entry.key,
      src: entry.sources[entry.sources.length - 1].path,
      srcSet: srcSet(entry),
      width: entry.width,
      height: entry.height,
      alt: entry.alt[locale],
      caption: entry.caption[locale],
      category: entry.category,
      color: entry.color,
    }));
  }

  return (
    <>
      <PageHero
        eyebrow={dict.gallery.eyebrow}
        title={dict.gallery.title}
        lead={dict.gallery.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.gallery }]}
        image="exhibition/metafo-2025-stand"
        imageAlt={getMedia("exhibition/metafo-2025-stand").alt[locale]}
        compact
      />

      <Section>
        <Shell>
          <GalleryGrid
            images={images}
            filters={[
              { key: "all", label: dict.gallery.filters.all },
              ...MEDIA_CATEGORIES.map((category) => ({
                key: category,
                label: dict.gallery.filters[category],
              })),
            ]}
            labels={{
              all: dict.gallery.filters.all,
              close: dict.actions.closeImage,
              next: dict.actions.nextImage,
              previous: dict.actions.previousImage,
              open: dict.actions.openImage,
              empty: dict.gallery.empty,
              counter: dict.gallery.counter,
            }}
          />
        </Shell>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.gallery, url: `/${locale}/gallery` },
            ])
          ),
        }}
      />
    </>
  );
}
