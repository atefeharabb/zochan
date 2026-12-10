import type { Metadata } from "next";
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
import type { ProductCardData } from "@/components/products/ProductCard";
import { ProductCatalogue, type CatalogueItem } from "@/components/products/ProductCatalogue";
import { CtaBand } from "@/components/sections/CtaBand";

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

export default async function ProductsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  type Item = CatalogueItem;
  let items: Item[] = [];

  try {
    const rows = await prisma.product.findMany({
      where: { status: "published", deletedAt: null },
      include: { translations: true, category: { include: { translations: true } } },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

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
  }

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
          <ProductCatalogue
            items={items}
            basePath={`/${locale}/products`}
            totalLabel={dict.products.title}
            labels={{
              search: dict.products.searchPlaceholder,
              filterCategory: dict.products.filterCategory,
              all: dict.actions.all,
              clear: dict.products.clearFilters,
              resultCount: dict.products.resultCount,
              empty: dict.products.empty,
              emptyHint: dict.products.emptyHint,
              viewDetails: dict.actions.viewDetails,
            }}
          />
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
