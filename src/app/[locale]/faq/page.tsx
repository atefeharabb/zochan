import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.faqTitle,
    description: dict.faq.lead,
    path: "/faq",
  });
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  let items: { id: string; question: string; answer: string }[] = [];
  try {
    const rows = await prisma.faq.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
    items = rows
      .map((row) => ({
        id: row.id,
        question: (locale === "fa" ? row.questionFa : locale === "tr" ? row.questionTr : row.questionEn) || row.questionEn,
        answer: (locale === "fa" ? row.answerFa : locale === "tr" ? row.answerTr : row.answerEn) || row.answerEn,
      }))
      .filter((row) => row.question && row.answer);
  } catch {
    items = [];
  }

  return (
    <>
      <PageHero
        eyebrow={dict.faq.eyebrow}
        title={dict.faq.title}
        lead={dict.faq.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.faq }]}
        compact
      />

      <Section>
        <Shell>
          <div className="mx-auto max-w-3xl">
            {items.length === 0 ? (
              <p className="rounded-panel border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-[13.5px] text-slate-500">
                {dict.faq.empty}
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {items.map((item) => (
                  <li key={item.id}>
                    <details className="group py-5">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[15px] font-semibold text-navy marker:hidden">
                        {item.question}
                        <Plus
                          className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 group-open:rotate-45"
                          aria-hidden="true"
                        />
                      </summary>
                      <p className="mt-3 max-w-2xl text-[13.5px] leading-[1.9] text-slate-600">{item.answer}</p>
                    </details>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-10 rounded-panel border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-[15px] font-semibold text-navy">{dict.faq.moreQuestion}</h2>
              <p className="mt-1.5 text-[13px] text-slate-500">{dict.faq.moreBody}</p>
              <Link
                href={`/${locale}/contact`}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-industrial-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-industrial-700"
              >
                {dict.actions.contactUs}
              </Link>
            </div>
          </div>
        </Shell>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript([
            faqJsonLd(items.map((item) => ({ question: item.question, answer: item.answer }))),
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.faq, url: `/${locale}/faq` },
            ]),
          ]),
        }}
      />
    </>
  );
}
