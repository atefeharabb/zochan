import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import { getDictionary } from "@/i18n";
import { formatDate, isLocale, locales, localeMeta, type Locale } from "@/i18n/config";
import { buildMetadata } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { pickTranslation } from "@/lib/utils";
import { renderRichText } from "@/server/security";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: slug === "terms" ? dict.legal.termsTitle : dict.legal.privacyTitle,
    description: dict.meta.description,
    path: `/legal/${slug}`,
    noIndex: true,
  });
}

/** Enumerated so the site can also be exported as static HTML (GitHub Pages demo). */
export function generateStaticParams() {
  return [{ slug: "privacy" }, { slug: "terms" }];
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  if (!["privacy", "terms"].includes(slug)) notFound();

  const page = await prisma.page.findUnique({
    where: { slug },
    include: { translations: true },
  }).catch(() => null);

  const translation = page ? pickTranslation(page.translations, locale) : undefined;

  if (!page || !page.isPublished) {
    return (
      <>
        <PageHero
          eyebrow={dict.legal.privacyTitle}
          title={slug === "terms" ? dict.legal.termsTitle : dict.legal.privacyTitle}
          homeLabel={`/${locale}`}
          crumbs={[{ label: slug === "terms" ? dict.legal.termsTitle : dict.legal.privacyTitle }]}
          compact
        />
        <Section>
          <Shell>
            <p className="rounded-panel border border-dashed border-slate-300 bg-slate-50 p-8 text-[13.5px] text-slate-500">
              {dict.legal.notFound}
            </p>
          </Shell>
        </Section>
      </>
    );
  }

  if (!translation) {
    return (
      <Section>
        <Shell>
          <div className="mx-auto max-w-xl rounded-panel border border-slate-200 bg-white p-8 text-center">
            <Info className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-semibold text-navy">{dict.legal.englishOnly}</h1>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {locales
                .filter((option) => option !== locale)
                .map((option) => (
                  <Link
                    key={option}
                    href={`/${option}/legal/${slug}`}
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

  return (
    <>
      <PageHero
        eyebrow={dict.meta.siteName}
        title={translation.title}
        homeLabel={`/${locale}`}
        crumbs={[{ label: translation.title }]}
        compact
      />
      <Section>
        <Shell>
          <p className="text-[11.5px] uppercase tracking-[0.14em] text-slate-400">
            {dict.legal.lastUpdated}: {formatDate(page.updatedAt, locale)}
          </p>
          <div
            className="prose-industrial mt-6 max-w-3xl"
            dangerouslySetInnerHTML={{ __html: renderRichText(translation.content) }}
          />
        </Shell>
      </Section>
    </>
  );
}
