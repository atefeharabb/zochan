import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Building2, FlaskConical, Microscope, Target, Telescope } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { getSettings } from "@/lib/site";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, SectionHeading, Shell } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Picture } from "@/components/ui/Picture";
import { CtaBand } from "@/components/sections/CtaBand";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.aboutTitle,
    description: dict.about.lead,
    path: "/about",
    image: "/media/infrastructure/foundry-hall-wide-1600.webp",
  });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);
  const settings = await getSettings();

  const values = [
    { key: "integrity", title: dict.about.valuesTitles.integrity, body: dict.about.valueBodies.integrity },
    { key: "precision", title: dict.about.valuesTitles.precision, body: dict.about.valueBodies.precision },
    { key: "partnership", title: dict.about.valuesTitles.partnership, body: dict.about.valueBodies.partnership },
    { key: "learning", title: dict.about.valuesTitles.learning, body: dict.about.valueBodies.learning },
  ];

  const timeline = [
    { title: dict.about.timeline.foundedTitle, body: dict.about.timeline.foundedBody },
    { title: dict.about.timeline.labTitle, body: dict.about.timeline.labBody },
    { title: dict.about.timeline.castingTitle, body: dict.about.timeline.castingBody },
    { title: dict.about.timeline.dimensionsTitle, body: dict.about.timeline.dimensionsBody },
    { title: dict.about.timeline.exhibitionTitle, body: dict.about.timeline.exhibitionBody },
  ];

  return (
    <>
      <PageHero
        eyebrow={dict.about.eyebrow}
        title={dict.about.title}
        lead={dict.about.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.about }]}
        image="infrastructure/foundry-hall"
        imageAlt={getMedia("infrastructure/foundry-hall").alt[locale]}
      />

      <Section>
        <Shell>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <Reveal className="lg:col-span-7">
              <SectionHeading eyebrow={dict.about.sections.company} title={dict.about.identity.title} />
              <dl className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {[
                  [dict.about.identity.legalName, settings.company.legalName[locale]],
                  [dict.about.identity.registration, settings.company.registrationNumber],
                  [dict.about.identity.nationalId, settings.company.nationalId],
                  [dict.about.identity.field, dict.about.identity.fieldValue],
                  [dict.about.identity.location, settings.contact.address[locale]],
                  [dict.about.sections.technology, dict.home.intro.facts.technologyValue],
                ].map(([label, value]) => (
                  <div key={label} className="border-t border-slate-200 pt-3">
                    <dt className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</dt>
                    <dd className="mt-1.5 text-[13.5px] font-medium text-navy" dir={value.match(/^\d+$/) ? "ltr" : undefined}>
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 max-w-xl text-[11.5px] leading-relaxed text-slate-400">
                {dict.about.identity.note}
              </p>
            </Reveal>

            <Reveal className="lg:col-span-5" delay={0.08}>
              <div className="rounded-panel border border-slate-200 bg-slate-50 p-6">
                <Building2 className="h-6 w-6 text-copper-600" aria-hidden="true" />
                <p className="mt-4 text-[13.5px] leading-[1.9] text-slate-600">{dict.home.intro.body}</p>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <Picture
                    image="production/crucible-pour"
                    alt={getMedia("production/crucible-pour").alt[locale]}
                    ratio="1 / 1"
                    className="rounded-lg"
                    sizes="200px"
                  />
                  <Picture
                    image="products/brass-billets"
                    alt={getMedia("products/brass-billets").alt[locale]}
                    ratio="1 / 1"
                    className="rounded-lg"
                    sizes="200px"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </Shell>
      </Section>

      <Section tone="muted">
        <Shell>
          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-panel border border-slate-200 bg-white p-7">
                <Target className="h-6 w-6 text-industrial-600" aria-hidden="true" />
                <h2 className="mt-4 text-xl font-semibold text-navy">{dict.about.sections.mission}</h2>
                <p className="mt-3 text-[14px] leading-[1.9] text-slate-600">{dict.about.missionBody}</p>
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="h-full rounded-panel border border-slate-200 bg-white p-7">
                <Telescope className="h-6 w-6 text-industrial-600" aria-hidden="true" />
                <h2 className="mt-4 text-xl font-semibold text-navy">{dict.about.sections.vision}</h2>
                <p className="mt-3 text-[14px] leading-[1.9] text-slate-600">{dict.about.visionBody}</p>
              </div>
            </Reveal>
          </div>

          <h2 className="display mt-14 text-2xl">{dict.about.sections.values}</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value, index) => (
              <Reveal key={value.key} delay={index * 0.05}>
                <div className="h-full rounded-card border border-slate-200 bg-white p-5">
                  <span className="font-mono text-[10.5px] tracking-[0.2em] text-copper-600">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-4 text-[15px] font-semibold text-navy">{value.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">{value.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Shell>
      </Section>

      <Section>
        <Shell>
          <SectionHeading eyebrow={dict.about.sections.history} title={dict.about.sections.milestones} lead={dict.about.historyLead} />
          <ol className="relative mt-10 space-y-0 border-s border-slate-200 ps-6">
            {timeline.map((item, index) => (
              <Reveal as="li" key={item.title} className="relative pb-9 last:pb-0" delay={index * 0.04}>
                <span
                  className="absolute -start-[31px] top-1 flex h-3 w-3 items-center justify-center rounded-full border-2 border-white bg-copper-500 ring-1 ring-copper-200"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-[10.5px] tracking-[0.2em] text-slate-400">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-[16px] font-semibold text-navy">{item.title}</h3>
                </div>
                <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-slate-600">{item.body}</p>
              </Reveal>
            ))}
          </ol>
          <p className="mt-8 max-w-2xl rounded-card border border-amber-200 bg-amber-50 p-4 text-[12px] leading-relaxed text-amber-900">
            {dict.technology.historicalBody}
          </p>
        </Shell>
      </Section>

      <Section tone="muted">
        <Shell>
          <div className="grid gap-10 lg:grid-cols-3">
            {[
              {
                icon: FlaskConical,
                title: dict.about.sections.capabilities,
                body: dict.about.techBody,
                href: `/${locale}/technology`,
                cta: dict.nav.technology,
              },
              {
                icon: Microscope,
                title: dict.about.sections.lab,
                body: dict.technology.labBody,
                href: `/${locale}/quality`,
                cta: dict.nav.quality,
              },
            ].map((block, index) => (
              <Reveal key={block.title} delay={index * 0.06}>
                <div className="flex h-full flex-col rounded-panel border border-slate-200 bg-white p-6">
                  <block.icon className="h-6 w-6 text-copper-600" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold text-navy">{block.title}</h3>
                  <p className="mt-2 flex-1 text-[13px] leading-relaxed text-slate-500">{block.body}</p>
                  <ButtonLink href={block.href} variant="ghost" size="sm" className="mt-4 self-start px-0 hover:bg-transparent">
                    {block.cta}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </ButtonLink>
                </div>
              </Reveal>
            ))}
            <Reveal delay={0.12}>
              <div className="h-full overflow-hidden rounded-panel border border-slate-200 bg-white">
                <Picture
                  image="exhibition/metafo-2025-stand"
                  alt={getMedia("exhibition/metafo-2025-stand").alt[locale]}
                  ratio="4 / 3"
                />
                <div className="p-5">
                  <h3 className="text-[15px] font-semibold text-navy">{dict.about.sections.gallery}</h3>
                  <ButtonLink href={`/${locale}/gallery`} variant="ghost" size="sm" className="mt-2 px-0 hover:bg-transparent">
                    {dict.actions.seeGallery}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </ButtonLink>
                </div>
              </div>
            </Reveal>
          </div>
        </Shell>
      </Section>

      <CtaBand
        title={dict.home.cta.title}
        body={dict.home.cta.body}
        primaryLabel={dict.home.cta.button}
        primaryHref={`/${locale}/cooperation`}
        secondaryLabel={dict.nav.contact}
        secondaryHref={`/${locale}/contact`}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.about, url: `/${locale}/about` },
            ])
          ),
        }}
      />
    </>
  );
}
