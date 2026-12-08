import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { getDictionary } from "@/i18n";
import { formatDate, isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { media, srcSet } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, SectionHeading, Shell } from "@/components/ui/Section";
import { GalleryGrid, type GalleryImage } from "@/components/gallery/GalleryGrid";
import { CoverImage } from "@/components/ui/CoverImage";
import { ButtonLink } from "@/components/ui/Button";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.exhibitionsTitle,
    description: dict.exhibitions.lead,
    path: "/exhibitions",
    image: "/media/exhibition/metafo-2025-stand-1600.webp",
  });
}

export default async function ExhibitionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  let events: {
    id: string;
    slug: string;
    title: string;
    summary: string | null;
    location: string | null;
    startDate: Date | null;
    endDate: Date | null;
    cover: string | null;
    externalUrl: string | null;
  }[] = [];

  try {
    const rows = await prisma.event.findMany({ where: { isActive: true }, orderBy: { startDate: "desc" } });
    events = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: (locale === "fa" ? row.titleFa : locale === "tr" ? row.titleTr : row.titleEn) || row.titleEn,
      summary: (locale === "fa" ? row.summaryFa : locale === "tr" ? row.summaryTr : row.summaryEn) || null,
      location: row.location,
      startDate: row.startDate,
      endDate: row.endDate,
      cover: row.coverImage,
      externalUrl: row.externalUrl,
    }));
  } catch {
    events = [];
  }

  const archive = Object.values(media)
    .filter((entry) => entry.category === "exhibition")
    .map((entry) => ({
      id: entry.key,
      src: entry.sources[entry.sources.length - 1].path,
      srcSet: srcSet(entry),
      width: entry.width,
      height: entry.height,
      alt: entry.alt[locale],
      caption: entry.caption[locale],
      category: entry.category,
      color: entry.color,
    })) satisfies GalleryImage[];

  return (
    <>
      <PageHero
        eyebrow={dict.exhibitions.eyebrow}
        title={dict.exhibitions.title}
        lead={dict.exhibitions.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.exhibitions }]}
        image="exhibition/stand-wide"
        imageAlt={media["exhibition/stand-wide"].alt[locale]}
        compact
      />

      <Section>
        <Shell>
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionHeading eyebrow={dict.exhibitions.eyebrow} title={dict.exhibitions.metafo} lead={dict.exhibitions.metafoBody} />
              <div className="mt-6 overflow-hidden rounded-panel border border-slate-200">
                <CoverImage
                  source="exhibition/metafo-2025-team"
                  alt={media["exhibition/metafo-2025-team"].alt[locale]}
                  ratio="16 / 9"
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                {dict.exhibitions.upcoming}
              </h2>
              {events.length ? (
                <ul className="mt-4 space-y-3">
                  {events.map((event) => (
                    <li key={event.id} className="rounded-card border border-slate-200 bg-white p-4">
                      <p className="text-[14px] font-semibold text-navy">{event.title}</p>
                      {event.summary ? (
                        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{event.summary}</p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap gap-3 text-[11.5px] text-slate-400">
                        {event.startDate ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatDate(event.startDate, locale)}
                          </span>
                        ) : null}
                        {event.location ? (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {event.location}
                          </span>
                        ) : null}
                      </div>
                      {event.externalUrl ? (
                        <Link
                          href={event.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-industrial-700 hover:text-copper-600"
                        >
                          {dict.actions.readMore}
                          <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-card border border-dashed border-slate-300 bg-slate-50 p-5 text-[12.5px] text-slate-500">
                  {dict.exhibitions.empty}
                </p>
              )}

              <ButtonLink href={`/${locale}/contact`} variant="outline" className="mt-5 w-full">
                {dict.exhibitions.visitCta}
              </ButtonLink>
            </div>
          </div>
        </Shell>
      </Section>

      <Section tone="muted">
        <Shell>
          <SectionHeading eyebrow={dict.gallery.eyebrow} title={dict.exhibitions.past} />
          <div className="mt-8">
            <GalleryGrid
              images={archive}
              filters={[
                { key: "all", label: dict.gallery.filters.all },
                { key: "exhibition", label: dict.gallery.filters.exhibition },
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
          </div>
        </Shell>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.exhibitions, url: `/${locale}/exhibitions` },
            ])
          ),
        }}
      />
    </>
  );
}
