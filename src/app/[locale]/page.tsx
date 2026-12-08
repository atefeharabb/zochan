import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Beaker,
  Boxes,
  Flame,
  Gauge,
  Microscope,
  ShieldCheck,
} from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { getSettings } from "@/lib/site";
import { prisma } from "@/lib/prisma";
import { pickTranslation } from "@/lib/utils";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { productGroups } from "@/content/product-groups";
import { industries } from "@/content/industries";
import { getMedia, media, srcSet } from "@/content/media";
import { Hero } from "@/components/home/Hero";
import { TechnologyFlow } from "@/components/home/TechnologyFlow";
import { StatsBand } from "@/components/home/StatsBand";
import { ProductCard, type ProductCardData } from "@/components/products/ProductCard";
import { IndustryGrid } from "@/components/sections/IndustryGrid";
import { CtaBand } from "@/components/sections/CtaBand";
import { Reveal } from "@/components/ui/Reveal";
import { Section, SectionHeading, Shell } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { Picture } from "@/components/ui/Picture";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.homeTitle,
    description: dict.seo.homeDescription,
    path: "/",
    keywords: dict.meta.keywords,
    image: "/media/production/twin-stream-pour-1600.webp",
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const dict = await getDictionary(locale);
  const settings = await getSettings();

  let products: (ProductCardData & { categoryLabel?: string })[] = [];
  try {
    const rows = await prisma.product.findMany({
      where: { status: "published", deletedAt: null },
      include: { translations: true, category: { include: { translations: true } } },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 5,
    });
    products = rows
      .map((product): (ProductCardData & { categoryLabel?: string }) | null => {
        const translation = pickTranslation(product.translations, locale);
        if (!translation) return null;
        const category = pickTranslation(product.category?.translations, locale);
        return {
          id: product.id,
          slug: product.slug,
          name: translation.name,
          short: translation.shortDescription,
          image: product.heroImage,
          category: category?.name,
        };
      })
      .filter((item): item is ProductCardData & { categoryLabel?: string } => item !== null);
  } catch {
    products = [];
  }

  if (products.length === 0) {
    products = productGroups.slice(0, 5).map((group) => ({
      id: group.slug,
      slug: group.slug,
      name: group.name[locale],
      short: group.short[locale],
      image: group.image,
    }));
  }

  const galleryKeys = [
    "production/continuous-casting-operator",
    "products/brass-billets",
    "products/tubes-blue",
    "exhibition/metafo-2025-stand",
    "infrastructure/off-gas-ducting",
    "products/components-still-life",
  ];

  const featuredIndustries = industries.slice(0, 6);

  const processSteps = [
    { title: dict.home.technology.steps.raw },
    { title: dict.home.technology.steps.melt },
    { title: dict.home.technology.steps.alloy },
    { title: dict.home.technology.steps.cast },
    { title: dict.home.technology.steps.sections },
    { title: dict.home.technology.steps.qc },
    { title: dict.home.technology.steps.packing },
  ];

  const qualityPoints = [
    dict.quality.stages.incoming,
    dict.quality.stages.process,
    dict.quality.stages.chemical,
    dict.quality.stages.mechanical,
    dict.quality.stages.ndt,
    dict.quality.stages.docs,
  ];

  const capabilities = [
    { icon: Flame, title: dict.home.capabilities.items.castingTitle, body: dict.home.capabilities.items.castingBody },
    { icon: Beaker, title: dict.home.capabilities.items.alloyTitle, body: dict.home.capabilities.items.alloyBody },
    { icon: Microscope, title: dict.home.capabilities.items.labTitle, body: dict.home.capabilities.items.labBody },
    { icon: Boxes, title: dict.home.capabilities.items.sectionsTitle, body: dict.home.capabilities.items.sectionsBody },
  ];

  const stats =
    settings.stats.enabled && settings.stats.items.length
      ? settings.stats.items
          .filter((item) => item.value && item.label[locale])
          .map((item) => ({ label: item.label[locale], value: item.value, suffix: item.suffix }))
      : [];

  return (
    <>
      <Hero
        eyebrow={dict.home.hero.eyebrow}
        title={dict.home.hero.title}
        subtitle={dict.home.hero.subtitle}
        primary={{ label: dict.home.hero.primary, href: `/${locale}/products` }}
        secondary={{ label: dict.home.hero.secondary, href: `/${locale}/about` }}
        scrollHint={dict.home.hero.scrollHint}
        badges={[dict.home.hero.statCasting, dict.home.hero.statQuality, dict.home.hero.statSections]}
        image="production/twin-stream-pour"
        imageAlt={getMedia("production/twin-stream-pour").alt[locale]}
      />

      {/* ---------------------------------------------------------------- intro */}
      <Section>
        <Shell>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
            <Reveal className="lg:col-span-6">
              <div className="relative">
                <Picture
                  image="infrastructure/foundry-hall-wide"
                  alt={getMedia("infrastructure/foundry-hall-wide").alt[locale]}
                  ratio="4 / 3"
                  className="rounded-panel"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
                <div className="absolute -bottom-5 start-5 hidden max-w-[220px] rounded-card border border-slate-200 bg-white/95 p-4 shadow-panel backdrop-blur sm:block">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-copper-600">
                    {dict.home.intro.facts.location}
                  </p>
                  <p className="mt-1.5 text-[12.5px] leading-snug text-slate-600">
                    {dict.home.intro.facts.locationValue}
                  </p>
                </div>
                <span
                  className="absolute -end-2 -top-2 hidden h-20 w-20 border-e-2 border-t-2 border-copper-500/40 sm:block"
                  aria-hidden="true"
                />
              </div>
            </Reveal>

            <Reveal className="lg:col-span-6" delay={0.1}>
              <SectionHeading
                eyebrow={dict.home.intro.eyebrow}
                title={dict.home.intro.title}
                lead={dict.home.intro.lead}
              />
              <p className="mt-4 text-[14.5px] leading-[1.9] text-slate-500">{dict.home.intro.body}</p>

              <dl className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                {[
                  [dict.home.intro.facts.location, dict.home.intro.facts.locationValue],
                  [dict.home.intro.facts.field, dict.home.intro.facts.fieldValue],
                  [dict.home.intro.facts.technology, dict.home.intro.facts.technologyValue],
                  [dict.home.intro.facts.products, dict.home.intro.facts.productsValue],
                ].map(([label, value]) => (
                  <div key={label} className="border-t border-slate-200 pt-3">
                    <dt className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</dt>
                    <dd className="mt-1.5 text-[13.5px] font-medium text-navy">{value}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-6 text-[11.5px] leading-relaxed text-slate-400">{dict.home.intro.note}</p>

              <ButtonLink href={`/${locale}/about`} variant="outline" className="mt-7">
                {dict.actions.learnMore}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
            </Reveal>
          </div>
        </Shell>
      </Section>

      {/* ------------------------------------------------------------- products */}
      <Section tone="muted">
        <Shell>
          <SectionHeading
            eyebrow={dict.home.products.eyebrow}
            title={dict.home.products.title}
            lead={dict.home.products.subtitle}
            aside={
              <ButtonLink href={`/${locale}/products`} variant="outline">
                {dict.home.products.cta}
                <ArrowUpRight className="h-4 w-4 flip-x" aria-hidden="true" />
              </ButtonLink>
            }
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.slice(0, 5).map((product, index) => (
              <Reveal key={product.id} delay={index * 0.05} className={index === 0 ? "sm:col-span-2" : undefined}>
                <ProductCard
                  product={{ ...product, index: index + 1 }}
                  href={`/${locale}/products/${product.slug}`}
                  ctaLabel={dict.actions.viewDetails}
                  className="h-full"
                />
              </Reveal>
            ))}
            <Reveal delay={0.3}>
              <Link
                href={`/${locale}/quote`}
                className="group flex h-full min-h-[220px] flex-col justify-between rounded-card bg-navy p-6 text-white transition-colors hover:bg-navy-800"
              >
                <Gauge className="h-7 w-7 text-copper-400" aria-hidden="true" />
                <div>
                  <p className="text-[16px] font-semibold">{dict.actions.requestQuote}</p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-slate-400">{dict.home.products.specNote}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-copper-400">
                    {dict.actions.requestQuoteShort}
                    <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </Shell>
      </Section>

      {/* ----------------------------------------------------------- technology */}
      <section className="relative overflow-hidden bg-navy py-16 sm:py-20 lg:py-24">
        <div className="pointer-events-none absolute inset-0 bg-copper-sheen" aria-hidden="true" />
        <Shell className="relative">
          <SectionHeading
            eyebrow={dict.home.technology.eyebrow}
            title={dict.home.technology.title}
            lead={dict.home.technology.subtitle}
            tone="dark"
            aside={
              <ButtonLink href={`/${locale}/technology`} variant="light">
                {dict.nav.technology}
                <ArrowUpRight className="h-4 w-4 flip-x" aria-hidden="true" />
              </ButtonLink>
            }
          />

          <Reveal className="mt-10">
            <div className="relative overflow-hidden rounded-panel border border-white/10">
              <Picture
                image="production/cast-bar-rollers"
                alt={getMedia("production/cast-bar-rollers").alt[locale]}
                ratio="21 / 9"
                sizes="100vw"
                className="w-full"
                imgClassName="opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" aria-hidden="true" />
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
                <p className="max-w-md text-[13px] leading-relaxed text-slate-300">{dict.technology.diagramLead}</p>
                <span className="rounded-full border border-white/20 bg-navy/60 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
                  HCC · {dict.home.hero.statCasting}
                </span>
              </div>
            </div>
          </Reveal>

          <div className="mt-6">
            <TechnologyFlow steps={processSteps.slice(0, 4)} />
          </div>
          <p className="mt-5 text-[11.5px] text-slate-500">{dict.home.technology.note}</p>
        </Shell>
      </section>

      {/* -------------------------------------------------------------- quality */}
      <Section>
        <Shell>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-14">
            <Reveal className="lg:col-span-5">
              <Picture
                image="quality/control-panel"
                alt={getMedia("quality/control-panel").alt[locale]}
                ratio="4 / 5"
                className="rounded-panel"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </Reveal>
            <Reveal className="lg:col-span-7" delay={0.08}>
              <SectionHeading
                eyebrow={dict.home.quality.eyebrow}
                title={dict.home.quality.title}
                lead={dict.home.quality.subtitle}
              />
              <ul className="mt-8 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {qualityPoints.map((point, index) => (
                  <li key={point} className="flex items-start gap-3 border-t border-slate-200 pt-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="text-[13.5px] text-slate-600">
                      <span className="me-1.5 font-mono text-[10px] text-slate-300">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      {point}
                    </span>
                  </li>
                ))}
              </ul>
              <ButtonLink href={`/${locale}/quality`} variant="outline" className="mt-8">
                {dict.home.quality.cta}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
            </Reveal>
          </div>
        </Shell>
      </Section>

      {/* --------------------------------------------------------- capabilities */}
      <Section tone="muted">
        <Shell>
          <SectionHeading
            eyebrow={dict.home.capabilities.eyebrow}
            title={dict.home.capabilities.title}
            lead={dict.home.capabilities.subtitle}
          />

          {stats.length ? (
            <Reveal className="mt-10">
              <StatsBand stats={stats} locale={locale} />
            </Reveal>
          ) : null}

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.06}>
                <div className="group h-full rounded-card border border-slate-200 bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lift">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-industrial-600 transition-colors group-hover:bg-copper-50 group-hover:text-copper-600">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-[14.5px] font-semibold text-navy">{item.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {!stats.length ? (
            <p className="mt-6 flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              {dict.home.capabilities.noStats}
            </p>
          ) : null}
        </Shell>
      </Section>

      {/* ------------------------------------------------------------ industries */}
      <Section>
        <Shell>
          <SectionHeading
            eyebrow={dict.home.industries.eyebrow}
            title={dict.home.industries.title}
            lead={dict.home.industries.subtitle}
            aside={
              <ButtonLink href={`/${locale}/industries`} variant="outline">
                {dict.home.industries.cta}
                <ArrowUpRight className="h-4 w-4 flip-x" aria-hidden="true" />
              </ButtonLink>
            }
          />
          <Reveal className="mt-9">
            <IndustryGrid
              locale={locale}
              ctaLabel={dict.actions.explore}
              className="lg:grid-cols-3"
            />
          </Reveal>
          <p className="mt-6 text-[11.5px] leading-relaxed text-slate-400">{dict.industries.note}</p>
        </Shell>
      </Section>

      {/* --------------------------------------------------------------- gallery */}
      <Section tone="muted" className="pb-0 sm:pb-0 lg:pb-0">
        <Shell>
          <SectionHeading
            eyebrow={dict.home.gallery.eyebrow}
            title={dict.home.gallery.title}
            lead={dict.home.gallery.subtitle}
            aside={
              <ButtonLink href={`/${locale}/gallery`} variant="outline">
                {dict.home.gallery.cta}
                <ArrowUpRight className="h-4 w-4 flip-x" aria-hidden="true" />
              </ButtonLink>
            }
          />
        </Shell>

        <div className="mt-9 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
          {galleryKeys.map((key, index) => {
            const entry = media[key];
            if (!entry) return null;
            return (
              <Link
                key={key}
                href={`/${locale}/gallery`}
                className={
                  index === 0
                    ? "group relative col-span-2 row-span-2 block overflow-hidden"
                    : "group relative block overflow-hidden"
                }
                aria-label={entry.caption[locale]}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={entry.sources[entry.sources.length - 1]?.path}
                  srcSet={srcSet(entry)}
                  sizes={index === 0 ? "(max-width: 640px) 100vw, 33vw" : "(max-width: 640px) 50vw, 16vw"}
                  alt={entry.alt[locale]}
                  width={entry.width}
                  height={entry.height}
                  loading="lazy"
                  decoding="async"
                  className="h-full min-h-[140px] w-full object-cover transition-transform duration-700 ease-industrial group-hover:scale-[1.05]"
                  style={{ aspectRatio: index === 0 ? "1 / 1" : "4 / 3" }}
                />
                <span className="absolute inset-0 bg-navy/20 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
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
            breadcrumbJsonLd([{ name: dict.meta.siteName, url: `/${locale}` }])
          ),
        }}
      />
    </>
  );
}
