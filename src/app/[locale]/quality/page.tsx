import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, FileText, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, SectionHeading, Shell } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { Picture } from "@/components/ui/Picture";
import { CtaBand } from "@/components/sections/CtaBand";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.qualityTitle,
    description: dict.quality.lead,
    path: "/quality",
    image: "/media/quality/control-panel-1600.webp",
  });
}

export default async function QualityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  let certificates: { id: string; path: string; title: string }[] = [];
  try {
    const rows = await prisma.media.findMany({
      where: { category: "certificates" },
      orderBy: { createdAt: "desc" },
      take: 12,
    });
    certificates = rows.map((row) => ({
      id: row.id,
      path: row.path.startsWith("/") ? row.path : `/${row.path}`,
      title:
        (locale === "fa" ? row.altFa : locale === "tr" ? row.altTr : row.altEn) || row.filename,
    }));
  } catch {
    certificates = [];
  }

  const stages = [
    { key: "incoming", title: dict.quality.stages.incoming, body: dict.quality.stages.incomingBody },
    { key: "process", title: dict.quality.stages.process, body: dict.quality.stages.processBody },
    { key: "chemical", title: dict.quality.stages.chemical, body: dict.quality.stages.chemicalBody },
    { key: "mechanical", title: dict.quality.stages.mechanical, body: dict.quality.stages.mechanicalBody },
    { key: "ndt", title: dict.quality.stages.ndt, body: dict.quality.stages.ndtBody },
    { key: "docs", title: dict.quality.stages.docs, body: dict.quality.stages.docsBody },
  ];

  return (
    <>
      <PageHero
        eyebrow={dict.quality.eyebrow}
        title={dict.quality.title}
        lead={dict.quality.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.quality }]}
        image="quality/control-panel"
        imageAlt={getMedia("quality/control-panel").alt[locale]}
      />

      <Section>
        <Shell>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <Reveal className="lg:col-span-7">
              <SectionHeading eyebrow={dict.quality.eyebrow} title={dict.quality.policyTitle} lead={dict.quality.policyBody} />
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {stages.map((stage, index) => (
                  <div key={stage.key} className="rounded-card border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <BadgeCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                      <span className="font-mono text-[10px] tracking-[0.18em] text-slate-300">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[14px] font-semibold text-navy">{stage.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">{stage.body}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal className="lg:col-span-5" delay={0.08}>
              <Picture
                image="quality/control-panel"
                alt={getMedia("quality/control-panel").alt[locale]}
                ratio="4 / 5"
                className="rounded-panel"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
              <div className="mt-4 rounded-card border border-slate-200 bg-slate-50 p-5">
                <ShieldCheck className="h-5 w-5 text-industrial-600" aria-hidden="true" />
                <p className="mt-2 text-[12px] leading-relaxed text-slate-500">{dict.quality.disclaimer}</p>
              </div>
            </Reveal>
          </div>
        </Shell>
      </Section>

      <Section tone="muted">
        <Shell>
          <SectionHeading eyebrow={dict.quality.certTitle} title={dict.quality.certTitle} lead={dict.quality.certLead} />
          {certificates.length ? (
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {certificates.map((certificate) => (
                <li key={certificate.id}>
                  <Link
                    href={certificate.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-card border border-slate-200 bg-white p-4 transition-colors hover:border-navy/30"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-navy">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-[13px] font-medium text-navy">{certificate.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-8 rounded-panel border border-dashed border-slate-300 bg-white p-8">
              <p className="max-w-2xl text-[13.5px] leading-relaxed text-slate-500">{dict.quality.certEmpty}</p>
            </div>
          )}
        </Shell>
      </Section>

      <CtaBand
        title={dict.quality.certTitle}
        body={dict.quality.certEmpty}
        primaryLabel={dict.actions.contactUs}
        primaryHref={`/${locale}/contact`}
        secondaryLabel={dict.actions.requestQuote}
        secondaryHref={`/${locale}/quote`}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.quality, url: `/${locale}/quality` },
            ])
          ),
        }}
      />
    </>
  );
}
