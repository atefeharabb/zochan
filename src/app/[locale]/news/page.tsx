import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react";
import { getDictionary } from "@/i18n";
import { formatDate, isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { pickTranslation, readingMinutes } from "@/lib/utils";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { CoverImage } from "@/components/ui/CoverImage";
import { Reveal } from "@/components/ui/Reveal";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.newsTitle,
    description: dict.news.lead,
    path: "/news",
  });
}

export default async function NewsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  let articles: {
    slug: string;
    title: string;
    excerpt: string | null;
    cover: string | null;
    publishedAt: Date | null;
    category: string | null;
    minutes: number;
  }[] = [];

  try {
    const rows = await prisma.article.findMany({
      where: { status: "published", deletedAt: null, publishedAt: { lte: new Date() } },
      include: { translations: true, category: { include: { translations: true } } },
      orderBy: { publishedAt: "desc" },
      take: 24,
    });
    articles = rows.flatMap((row) => {
      const translation = pickTranslation(row.translations, locale);
      if (!translation) return [];
      return [
        {
          slug: row.slug,
          title: translation.title,
          excerpt: translation.excerpt,
          cover: row.coverImage,
          publishedAt: row.publishedAt,
          category: pickTranslation(row.category?.translations, locale)?.name ?? null,
          minutes: readingMinutes(translation.content),
        },
      ];
    });
  } catch {
    articles = [];
  }

  const [featured, ...rest] = articles;

  return (
    <>
      <PageHero
        eyebrow={dict.news.eyebrow}
        title={dict.news.title}
        lead={dict.news.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.news }]}
        image="quality/control-panel"
        imageAlt={getMedia("quality/control-panel").alt[locale]}
        compact
      />

      <Section>
        <Shell>
          {articles.length === 0 ? (
            <div className="rounded-panel border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <p className="text-[15px] font-semibold text-navy">{dict.news.empty}</p>
              <p className="mt-2 text-[13px] text-slate-500">{dict.news.emptyHint}</p>
            </div>
          ) : (
            <>
              {featured ? (
                <Reveal>
                  <Link
                    href={`/${locale}/news/${featured.slug}`}
                    className="group grid overflow-hidden rounded-panel border border-slate-200 bg-white lg:grid-cols-2"
                  >
                    <CoverImage
                      source={featured.cover}
                      alt={featured.title}
                      ratio="16 / 10"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="flex flex-col justify-center p-6 sm:p-9">
                      <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.14em] text-slate-400">
                        {featured.category ? <span className="text-copper-600">{featured.category}</span> : null}
                        {featured.publishedAt ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatDate(featured.publishedAt, locale)}
                          </span>
                        ) : null}
                      </div>
                      <h2 className="mt-3 text-2xl font-semibold leading-snug text-navy transition-colors group-hover:text-industrial-700 sm:text-3xl">
                        {featured.title}
                      </h2>
                      {featured.excerpt ? (
                        <p className="mt-3 text-[13.5px] leading-relaxed text-slate-500">{featured.excerpt}</p>
                      ) : null}
                      <div className="mt-5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-navy">
                          {dict.news.readMore}
                          <ArrowUpRight className="h-4 w-4 flip-x" aria-hidden="true" />
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-400">
                          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                          {featured.minutes} {dict.news.readingTime}
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ) : null}

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((article, index) => (
                  <Reveal key={article.slug} delay={Math.min(index * 0.05, 0.25)}>
                    <Link
                      href={`/${locale}/news/${article.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-card border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
                    >
                      <CoverImage
                        source={article.cover}
                        alt={article.title}
                        ratio="16 / 10"
                        imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.14em] text-slate-400">
                          {article.category ? <span className="text-copper-600">{article.category}</span> : null}
                          {article.publishedAt ? <span>{formatDate(article.publishedAt, locale)}</span> : null}
                        </div>
                        <h3 className="mt-2 text-[15.5px] font-semibold leading-snug text-navy transition-colors group-hover:text-industrial-700">
                          {article.title}
                        </h3>
                        {article.excerpt ? (
                          <p className="mt-2 line-clamp-3 text-[12.5px] leading-relaxed text-slate-500">{article.excerpt}</p>
                        ) : null}
                        <span className="mt-auto pt-4 text-[11.5px] text-slate-400">
                          {article.minutes} {dict.news.readingTime}
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </>
          )}
        </Shell>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.news, url: `/${locale}/news` },
            ])
          ),
        }}
      />
    </>
  );
}
