import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Download, FileText, Info } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, locales, localeMeta, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { pickTranslation } from "@/lib/utils";
import { getMedia, tryGetMedia } from "@/content/media";
import { productGroups } from "@/content/product-groups";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { Picture } from "@/components/ui/Picture";
import { ButtonLink } from "@/components/ui/Button";
import { ProductSpecs, type SpecRow } from "@/components/products/ProductSpecs";
import { ProductCard } from "@/components/products/ProductCard";
import { CtaBand } from "@/components/sections/CtaBand";

type Loaded = {
  slug: string;
  name: string;
  short: string | null;
  description: string | null;
  applications: string | null;
  dimensions: string | null;
  standards: string | null;
  alloyCode: string | null;
  image: string;
  datasheet: string | null;
  specs: SpecRow[];
  category: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
};

/** Enumerated so the site can also be exported as static HTML (GitHub Pages demo). */
export async function generateStaticParams() {
  try {
    const rows = await prisma.product.findMany({
      where: { deletedAt: null, status: "published" },
      select: { slug: true },
    });
    return rows.map((row) => ({ slug: row.slug }));
  } catch {
    return [];
  }
}

async function loadProduct(slug: string, locale: Locale): Promise<{ item: Loaded | null; missingTranslation: boolean }> {
  try {
    const product = await prisma.product.findFirst({
      where: { slug, deletedAt: null, status: "published" },
      include: {
        translations: true,
        specs: { orderBy: { sortOrder: "asc" } },
        category: { include: { translations: true } },
      },
    });
    if (product) {
      const translation = pickTranslation(product.translations, locale);
      if (!translation) return { item: null, missingTranslation: true };
      return {
        item: {
          slug: product.slug,
          name: translation.name,
          short: translation.shortDescription,
          description: translation.description,
          applications: translation.applications,
          dimensions: translation.dimensions,
          standards: translation.standards,
          alloyCode: product.alloyCode,
          image: product.heroImage ?? "products/brass-round-bars",
          datasheet: product.datasheetPath,
          category: pickTranslation(product.category?.translations, locale)?.name ?? null,
          seoTitle: translation.seoTitle,
          seoDescription: translation.seoDescription,
          specs: product.specs.map((spec) => ({
            id: spec.id,
            group: spec.group,
            label: spec.label,
            symbol: spec.symbol,
            minValue: spec.minValue,
            maxValue: spec.maxValue,
            value: spec.value,
            unit: spec.unit,
          })),
        },
        missingTranslation: false,
      };
    }
  } catch {
    /* fall through to the documented product groups */
  }

  const group = productGroups.find((entry) => entry.slug === slug);
  if (!group) return { item: null, missingTranslation: false };
  return {
    item: {
      slug: group.slug,
      name: group.name[locale],
      short: group.short[locale],
      description: null,
      applications: null,
      dimensions: null,
      standards: null,
      alloyCode: null,
      image: group.image,
      datasheet: null,
      specs: [],
      category: null,
      seoTitle: null,
      seoDescription: null,
    },
    missingTranslation: false,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  const { item } = await loadProduct(slug, resolved);
  if (!item) return {};
  return buildMetadata({
    locale: resolved,
    title: item.seoTitle || `${item.name} — ${dict.meta.siteName}`,
    description: item.seoDescription || item.short || dict.meta.description,
    path: `/products/${slug}`,
    image: tryGetMedia(item.image)?.sources.at(-1)?.path,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);
  const { item, missingTranslation } = await loadProduct(slug, locale);

  if (missingTranslation) {
    return (
      <Section>
        <Shell>
          <div className="mx-auto max-w-xl rounded-panel border border-slate-200 bg-white p-8 text-center">
            <Info className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-semibold text-navy">{dict.products.detail.notTranslated}</h1>
            <p className="mt-2 text-[13px] text-slate-500">{dict.products.detail.availableIn}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {locales
                .filter((option) => option !== locale)
                .map((option) => (
                  <Link
                    key={option}
                    href={`/${option}/products/${slug}`}
                    lang={localeMeta[option].htmlLang}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:border-navy"
                  >
                    {localeMeta[option].nativeName}
                  </Link>
                ))}
            </div>
          </div>
        </Shell>
      </Section>
    );
  }

  if (!item) notFound();

  const image = getMedia(item.image);
  const related = productGroups.filter((group) => group.slug !== item.slug).slice(0, 3);
  const hasSpecs = item.specs.length > 0;

  return (
    <>
      <PageHero
        eyebrow={item.category ?? dict.products.eyebrow}
        title={item.name}
        lead={item.short ?? undefined}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.products, href: `/${locale}/products` }, { label: item.name }]}
        image={item.image}
        imageAlt={image.alt[locale]}
        compact
      />

      <Section>
        <Shell>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <div className="prose-industrial max-w-none">
                <h2 className="mt-0 text-2xl">{dict.products.detail.overview}</h2>
                <p>{item.description || item.short || dict.products.detail.specsUnavailable}</p>
              </div>

              {item.applications ? (
                <div className="mt-8">
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {dict.products.detail.applications}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-slate-600">
                    {item.applications}
                  </p>
                </div>
              ) : null}

              <div className="mt-10">
                {hasSpecs ? (
                  <ProductSpecs specs={item.specs} dict={dict} />
                ) : (
                  <div className="rounded-panel border border-dashed border-slate-300 bg-slate-50 p-6">
                    <p className="text-[13px] leading-relaxed text-slate-500">{dict.products.detail.specsUnavailable}</p>
                    <ButtonLink href={`/${locale}/quote?product=${item.slug}`} variant="outline" size="sm" className="mt-4">
                      {dict.actions.requestQuote}
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </ButtonLink>
                  </div>
                )}
              </div>

              <dl className="mt-10 grid gap-6 sm:grid-cols-2">
                {[
                  [dict.products.detail.dimensions, item.dimensions],
                  [dict.products.detail.standards, item.standards],
                  [dict.products.detail.specTableElement, item.alloyCode],
                ]
                  .filter(([, value]) => Boolean(value))
                  .map(([label, value]) => (
                    <div key={label as string} className="border-t border-slate-200 pt-3">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</dt>
                      <dd className="mt-1.5 text-[13.5px] text-slate-600">{value}</dd>
                    </div>
                  ))}
              </dl>
            </div>

            <aside className="lg:col-span-5">
              <div className="sticky top-28 space-y-4">
                <Picture
                  image={item.image}
                  alt={image.alt[locale]}
                  ratio="4 / 3"
                  className="rounded-panel"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  priority
                />

                <div className="rounded-panel border border-slate-200 bg-white p-5">
                  <h2 className="text-[14px] font-semibold text-navy">{dict.actions.requestQuote}</h2>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-slate-500">{dict.quote.lead}</p>
                  <ButtonLink href={`/${locale}/quote?product=${item.slug}`} variant="copper" className="mt-4 w-full">
                    {dict.products.detail.quoteCta}
                  </ButtonLink>

                  {item.datasheet ? (
                    <a
                      href={item.datasheet}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-[13px] font-semibold text-navy transition-colors hover:border-navy"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {dict.products.detail.datasheet}
                    </a>
                  ) : (
                    <p className="mt-3 flex items-start gap-2 text-[11.5px] text-slate-400">
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {dict.products.detail.specsUnavailable}
                    </p>
                  )}
                </div>

                <Link
                  href={`/${locale}/products`}
                  className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-slate-500 hover:text-navy"
                >
                  <ArrowUpRight className="h-3.5 w-3.5 rotate-180 flip-x" aria-hidden="true" />
                  {dict.products.detail.backToProducts}
                </Link>
              </div>
            </aside>
          </div>
        </Shell>
      </Section>

      <Section tone="muted">
        <Shell>
          <h2 className="display text-2xl">{dict.products.detail.related}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((group, index) => (
              <ProductCard
                key={group.slug}
                product={{
                  id: group.slug,
                  slug: group.slug,
                  name: group.name[locale],
                  short: group.short[locale],
                  image: group.image,
                  index: index + 1,
                }}
                href={`/${locale}/products/${group.slug}`}
                ctaLabel={dict.actions.viewDetails}
                className="h-full"
              />
            ))}
          </div>
        </Shell>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript([
            productJsonLd({
              name: item.name,
              description: item.short ?? dict.meta.description,
              slug: item.slug,
              locale,
              image: image.sources.at(-1)?.path,
              category: item.category ?? undefined,
            }),
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.products, url: `/${locale}/products` },
              { name: item.name, url: `/${locale}/products/${item.slug}` },
            ]),
          ]),
        }}
      />
    </>
  );
}
