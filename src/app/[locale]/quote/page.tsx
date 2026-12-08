import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock3, FileCheck2, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { pickTranslation } from "@/lib/utils";
import { productGroups } from "@/content/product-groups";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { QuoteForm } from "@/components/forms/QuoteForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.quoteTitle,
    description: dict.quote.lead,
    path: "/quote",
    image: "/media/products/components-still-life-1600.webp",
  });
}

export default async function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ product?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);
  // The static export has no request query string: the form starts empty.
  const { product: requestedSlug } =
    process.env.ZOUCHAN_STATIC_EXPORT === "1" ? ({ product: undefined } as { product?: string }) : await searchParams;

  let products: { id: string; slug: string; name: string }[] = [];
  try {
    const rows = await prisma.product.findMany({
      where: { status: "published", deletedAt: null },
      include: { translations: true },
      orderBy: { sortOrder: "asc" },
    });
    products = rows
      .map((row) => {
        const translation = pickTranslation(row.translations, locale);
        if (!translation) return null;
        return { id: row.id, slug: row.slug, name: translation.name };
      })
      .filter((row): row is { id: string; slug: string; name: string } => Boolean(row));
  } catch {
    products = [];
  }

  if (products.length === 0) {
    products = productGroups.map((group) => ({ id: group.slug, slug: group.slug, name: group.name[locale] }));
  }

  const steps = [
    { icon: FileCheck2, text: dict.quote.lead },
    { icon: Clock3, text: dict.contact.successBody },
    { icon: ShieldCheck, text: dict.settings.cookiesBody },
  ];

  return (
    <>
      <PageHero
        eyebrow={dict.quote.eyebrow}
        title={dict.quote.title}
        lead={dict.quote.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.quote }]}
        image="products/components-still-life"
        imageAlt={getMedia("products/components-still-life").alt[locale]}
        compact
      />

      <Section>
        <Shell>
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8 lg:order-1">
              <QuoteForm
                locale={locale}
                products={products}
                initialProductSlug={requestedSlug}
                dict={dict}
                contactHref={`/${locale}/contact`}
              />
            </div>
            <aside className="lg:col-span-4 lg:order-2">
              <div className="rounded-panel border border-slate-200 bg-slate-50 p-6">
                <ul className="space-y-5">
                  {steps.map((item) => (
                    <li key={item.text} className="flex gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-industrial-600 shadow-sm">
                        <item.icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <p className="text-[12.5px] leading-relaxed text-slate-600">{item.text}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </Shell>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.quote, url: `/${locale}/quote` },
            ])
          ),
        }}
      />
    </>
  );
}
