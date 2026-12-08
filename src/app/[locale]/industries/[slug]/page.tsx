import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { industries, getIndustry } from "@/content/industries";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, SectionHeading, Shell } from "@/components/ui/Section";
import { Picture } from "@/components/ui/Picture";
import { CtaBand } from "@/components/sections/CtaBand";

export function generateStaticParams() {
  return industries.flatMap((industry) =>
    (["fa", "en", "tr"] as const).map((locale) => ({ locale, slug: industry.slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const industry = getIndustry(slug);
  if (!industry) return {};
  return buildMetadata({
    locale: resolved,
    title: industry.name[resolved],
    description: industry.lead[resolved],
    path: `/industries/${slug}`,
  });
}

export default async function IndustryDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const industry = getIndustry(slug);
  if (!industry) notFound();

  const dict = await getDictionary(locale);
  const image = getMedia(industry.image);

  return (
    <>
      <PageHero
        eyebrow={dict.industries.eyebrow}
        title={industry.name[locale]}
        lead={industry.lead[locale]}
        homeLabel={`/${locale}`}
        crumbs={[
          { label: dict.nav.industries, href: `/${locale}/industries` },
          { label: industry.name[locale] },
        ]}
        image={industry.image}
        imageAlt={image.alt[locale]}
      />

      <Section>
        <Shell>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <SectionHeading eyebrow={dict.industries.applicationsTitle} title={industry.name[locale]} lead={industry.body[locale]} />

              <div className="mt-9 grid gap-3 sm:grid-cols-2">
                <div className="rounded-panel border border-slate-200 bg-white p-6">
                  <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {dict.industries.applicationsTitle}
                  </h2>
                  <ul className="mt-4 space-y-2.5">
                    {industry.applications[locale].map((application) => (
                      <li key={application} className="flex items-start gap-2 text-[13.5px] text-slate-600">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-copper-500" aria-hidden="true" />
                        {application}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-panel border border-slate-200 bg-navy p-6 text-white">
                  <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    {dict.industries.alloysTitle}
                  </h2>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {industry.alloys[locale].map((alloy) => (
                      <li
                        key={alloy}
                        className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-slate-200"
                      >
                        {alloy}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/${locale}/products`}
                    className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-copper-400 hover:text-copper-300"
                  >
                    {dict.industries.relatedProducts}
                    <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <p className="mt-6 text-[11.5px] leading-relaxed text-slate-400">{dict.industries.note}</p>

              <Link
                href={`/${locale}/quote`}
                className="mt-8 inline-flex items-center gap-2 rounded-lg bg-industrial-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-industrial-700"
              >
                {dict.industries.cta}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-5">
              <Picture
                image={industry.image}
                alt={image.alt[locale]}
                ratio="4 / 5"
                className="rounded-panel"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
              <ul className="mt-4 grid gap-2">
                {industries
                  .filter((item) => item.slug !== industry.slug)
                  .slice(0, 4)
                  .map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={`/${locale}/industries/${item.slug}`}
                        className="group flex items-center justify-between border-b border-slate-200 py-2.5 text-[13px] text-slate-600 transition-colors hover:text-navy"
                      >
                        {item.name[locale]}
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition-colors group-hover:text-copper-500 flip-x" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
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
              { name: industry.name[locale], url: `/${locale}/industries/${industry.slug}` },
            ])
          ),
        }}
      />
    </>
  );
}
