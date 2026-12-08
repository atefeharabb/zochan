import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, SectionHeading, Shell } from "@/components/ui/Section";
import { IndustryGrid } from "@/components/sections/IndustryGrid";
import { Reveal } from "@/components/ui/Reveal";
import { CtaBand } from "@/components/sections/CtaBand";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.industriesTitle,
    description: dict.industries.lead,
    path: "/industries",
    image: "/media/products/components-still-life-1600.webp",
  });
}

export default async function IndustriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  return (
    <>
      <PageHero
        eyebrow={dict.industries.eyebrow}
        title={dict.industries.title}
        lead={dict.industries.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.industries }]}
        image="products/components-still-life"
        imageAlt={getMedia("products/components-still-life").alt[locale]}
      />

      <Section>
        <Shell>
          <SectionHeading
            eyebrow={dict.industries.eyebrow}
            title={dict.industries.applicationsTitle}
            lead={dict.industries.lead}
          />
          <Reveal className="mt-10">
            <IndustryGrid locale={locale} ctaLabel={dict.actions.explore} />
          </Reveal>
          <p className="mt-8 max-w-3xl rounded-card border border-slate-200 bg-slate-50 p-4 text-[12px] leading-relaxed text-slate-500">
            {dict.industries.note}
          </p>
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
              { name: dict.nav.industries, url: `/${locale}/industries` },
            ])
          ),
        }}
      />
    </>
  );
}
