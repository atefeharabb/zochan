import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Gauge, Thermometer, Waves, Wrench } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, SectionHeading, Shell } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { Picture } from "@/components/ui/Picture";
import { ButtonLink } from "@/components/ui/Button";
import { HccDiagram } from "@/components/technology/HccDiagram";
import { TechnologyFlow } from "@/components/home/TechnologyFlow";
import { CtaBand } from "@/components/sections/CtaBand";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.technologyTitle,
    description: dict.technology.lead,
    path: "/technology",
    image: "/media/production/cast-bar-rollers-1600.webp",
  });
}

export default async function TechnologyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  const steps = [
    dict.home.technology.steps.raw,
    dict.home.technology.steps.melt,
    dict.home.technology.steps.alloy,
    dict.home.technology.steps.cast,
    dict.home.technology.steps.sections,
    dict.home.technology.steps.qc,
    dict.home.technology.steps.packing,
  ];

  const parameters = [
    { icon: Thermometer, label: dict.technology.equipmentTitle, value: dict.home.technology.steps.melt },
    { icon: Gauge, label: dict.technology.diagramParts.withdrawal, value: dict.technology.equipmentBody },
    { icon: Waves, label: dict.technology.diagramParts.cooling, value: dict.technology.labBody },
    { icon: Wrench, label: dict.technology.diagramParts.saw, value: dict.technology.labBody },
  ];

  return (
    <>
      <PageHero
        eyebrow={dict.technology.eyebrow}
        title={dict.technology.title}
        lead={dict.technology.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.technology }]}
        image="production/cast-bar-rollers"
        imageAlt={getMedia("production/cast-bar-rollers").alt[locale]}
      />

      <Section>
        <Shell>
          <SectionHeading
            eyebrow={dict.home.technology.eyebrow}
            title={dict.technology.processTitle}
            lead={dict.home.technology.subtitle}
          />
          <div className="mt-9 rounded-panel bg-navy p-5 sm:p-7">
            <TechnologyFlow
              steps={steps.map((title) => ({ title }))}
              className="lg:grid-cols-4"
            />
            <p className="mt-5 text-[11.5px] text-slate-500">{dict.technology.processNote}</p>
          </div>
        </Shell>
      </Section>

      <Section tone="muted">
        <Shell>
          <SectionHeading eyebrow={dict.technology.eyebrow} title={dict.technology.diagramTitle} lead={dict.technology.diagramLead} />
          <Reveal className="mt-9">
            <HccDiagram dict={dict} />
          </Reveal>
        </Shell>
      </Section>

      <Section>
        <Shell>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <Reveal className="lg:col-span-6">
              <SectionHeading eyebrow={dict.technology.equipmentTitle} title={dict.technology.equipmentTitle} lead={dict.technology.equipmentBody} />
              <dl className="mt-8 space-y-5">
                {parameters.slice(0, 3).map((item) => (
                  <div key={item.label} className="flex gap-4 border-t border-slate-200 pt-4">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-industrial-600">
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <dt className="text-[13.5px] font-semibold text-navy">{item.label}</dt>
                      <dd className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{item.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </Reveal>
            <Reveal className="lg:col-span-6" delay={0.08}>
              <div className="grid grid-cols-2 gap-3">
                <Picture
                  image="production/melt-degassing"
                  alt={getMedia("production/melt-degassing").alt[locale]}
                  ratio="3 / 4"
                  className="rounded-card"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                />
                <Picture
                  image="production/continuous-casting-operator"
                  alt={getMedia("production/continuous-casting-operator").alt[locale]}
                  ratio="3 / 4"
                  className="rounded-card"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                />
                <Picture
                  image="production/ladle-pour"
                  alt={getMedia("production/ladle-pour").alt[locale]}
                  ratio="3 / 2"
                  className="col-span-2 rounded-card"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </Reveal>
          </div>
        </Shell>
      </Section>

      <Section tone="muted">
        <Shell>
          <div className="grid gap-8 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <SectionHeading eyebrow={dict.technology.labTitle} title={dict.technology.labTitle} lead={dict.technology.labBody} />
              <ButtonLink href={`/${locale}/quality`} variant="outline" className="mt-6">
                {dict.nav.quality}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
            </Reveal>
            <Reveal className="lg:col-span-7" delay={0.06}>
              <div className="rounded-panel border border-amber-200 bg-amber-50 p-6">
                <h3 className="text-[15px] font-semibold text-amber-900">{dict.technology.historicalTitle}</h3>
                <p className="mt-2 text-[13px] leading-[1.9] text-amber-900/90">{dict.technology.historicalBody}</p>
              </div>
            </Reveal>
          </div>
        </Shell>
      </Section>

      <CtaBand
        title={dict.technology.ctaTitle}
        body={dict.technology.ctaBody}
        primaryLabel={dict.actions.requestQuote}
        primaryHref={`/${locale}/quote`}
        secondaryLabel={dict.actions.getInTouch}
        secondaryHref={`/${locale}/contact`}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.technology, url: `/${locale}/technology` },
            ])
          ),
        }}
      />
    </>
  );
}
