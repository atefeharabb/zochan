import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { pickTranslation } from "@/lib/utils";
import { getMedia } from "@/content/media";
import { productGroups } from "@/content/product-groups";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { ProductCard, type ProductCardData } from "@/components/products/ProductCard";
import { ProductFilters, type FilterCategory } from "@/components/products/ProductFilters";
import { CtaBand } from "@/components/sections/CtaBand";
import { Reveal } from "@/components/ui/Reveal";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.productsTitle,
    description: dict.products.lead,
    path: "/products",
    image: "/media/products/brass-billets-1600.webp",
  });
}

type Search = { q?: string; category?: string };

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Search>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);
  // The static export has no request query string: render the full catalogue.
  const { q, category } =
    process.env.ZOUCHAN_STATIC_EXPORT === "1"
      ? ({ q: undefined, category: undefined } as Search)
      : await searchParams;
  const query = (q ?? "").trim().toLowerCase();

  type Item = ProductCardData & { categorySlug?: string; search: string };
  let items: Item[] = [];
  let categories: FilterCategory[] = [];

  try {
    const [rows, categoryRows] = await Promise.all([
      prisma.product.findMany({
        where: { status: "published", deletedAt: null },
        include: { translations: true, category: { include: { translations: true } } },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.category.findMany({
        where: { isActive: true },
        include: { translations: true, _count: { select: { products: true } } },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    items = rows
      .map((product): Item | null => {
        const translation = pickTranslation(product.translations, locale);
        if (!translation) return null;
        const categoryTranslation = pickTranslation(product.category?.translations, locale);
        return {
          id: product.id,
          slug: product.slug,
          name: translation.name,
          short: translation.shortDescription,
          image: product.heroImage,
          category: categoryTranslation?.name,
          categorySlug: product.category?.slug,
          search: `${translation.name} ${translation.shortDescription ?? ""} ${product.alloyCode ?? ""}`.toLowerCase(),
        };
      })
      .filter((item): item is Item => item !== null);

    categories = categoryRows
      .map((row): FilterCategory | null => {
        const translation = pickTranslation(row.translations, locale);
        if (!translation) return null;
        return { slug: row.slug, name: translation.name, count: row._count.products };
      })
      .filter((row): row is FilterCategory => row !== null);
  } catch {
    items = [];
  }

  if (items.length === 0) {
    items = productGroups.map((group) => ({
      id: group.slug,
      slug: group.slug,
      name: group.name[locale],
      short: group.short[locale],
      image: group.image,
      search: `${group.name[locale]} ${group.short[locale]}`.toLowerCase(),
    }));
    categories = [];
  }

  const filtered = items.filter((item) => {
    const matchesQuery = !query || item.search.includes(query);
    const matchesCategory = !category || item.categorySlug === category;
    return matchesQuery && matchesCategory;
  });

  return (
    <>
      <PageHero
        eyebrow={dict.products.eyebrow}
        title={dict.products.title}
        lead={dict.products.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.products }]}
        image="products/brass-billets"
        imageAlt={getMedia("products/brass-billets").alt[locale]}
      />

      <Section>
        <Shell>
          <Suspense
            fallback={<div className="h-[76px] rounded-panel border border-slate-200 bg-slate-50" aria-hidden="true" />}
          >
            <ProductFilters
              locale={locale}
              categories={categories}
              total={filtered.length}
              labels={{
                search: dict.products.searchPlaceholder,
                filterCategory: dict.products.filterCategory,
                all: dict.actions.all,
                clear: dict.products.clearFilters,
                resultCount: dict.products.resultCount,
              }}
            />
          </Suspense>

          {filtered.length ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item, index) => (
                <Reveal key={item.slug} delay={Math.min(index * 0.04, 0.24)}>
                  <ProductCard
                    product={{ ...item, index: index + 1 }}
                    href={`/${locale}/products/${item.slug}`}
                    ctaLabel={dict.actions.viewDetails}
                    className="h-full"
                  />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-panel border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <p className="text-[15px] font-semibold text-navy">{dict.products.empty}</p>
              <p className="mt-2 text-[13px] text-slate-500">{dict.products.emptyHint}</p>
            </div>
          )}
        </Shell>
      </Section>

      <CtaBand
        title={dict.home.cta.title}
        body={dict.home.cta.body}
        primaryLabel={dict.actions.requestQuote}
        primaryHref={`/${locale}/quote`}
        secondaryLabel={dict.nav.contact}
        secondaryHref={`/${locale}/contact`}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.products, url: `/${locale}/products` },
            ])
          ),
        }}
      />
    </>
  );
}
