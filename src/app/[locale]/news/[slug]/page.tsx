import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarDays, Clock3, Info } from "lucide-react";
import { getDictionary } from "@/i18n";
import { formatDate, isLocale, locales, localeMeta, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd, articleJsonLd } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { pickTranslation, readingMinutes } from "@/lib/utils";
import { renderRichText } from "@/server/security";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { CoverImage } from "@/components/ui/CoverImage";
import { CtaBand } from "@/components/sections/CtaBand";

type ArticleData = {
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover: string | null;
  publishedAt: Date;
  category: string | null;
  tags: string[];
  author: string;
};

/** Enumerated so the site can also be exported as static HTML (GitHub Pages demo). */
export async function generateStaticParams() {
  try {
    const rows = await prisma.article.findMany({
      where: { deletedAt: null, status: "published", publishedAt: { lte: new Date() } },
      select: { slug: true },
    });
    return rows.map((row) => ({ slug: row.slug }));
  } catch {
    return [];
  }
}

async function loadArticle(slug: string, locale: Locale): Promise<{ article: ArticleData | null; untranslated: boolean }> {
  try {
    const row = await prisma.article.findFirst({
      where: { slug, deletedAt: null, status: "published", publishedAt: { lte: new Date() } },
      include: { translations: true, category: { include: { translations: true } }, author: true },
    });
    if (!row) return { article: null, untranslated: false };
    const translation = pickTranslation(row.translations, locale);
    if (!translation) return { article: null, untranslated: true };
    return {
      article: {
        slug: row.slug,
        title: translation.title,
        excerpt: translation.excerpt,
        content: translation.content ?? "",
        cover: row.coverImage,
        publishedAt: row.publishedAt ?? row.createdAt,
        category: pickTranslation(row.category?.translations, locale)?.name ?? null,
        tags: (translation.tags ?? "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        author: row.author?.name ?? "Zouchan Copper Industries",
      },
      untranslated: false,
    };
  } catch {
    return { article: null, untranslated: false };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const { article } = await loadArticle(slug, resolved);
  if (!article) return {};
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: article.title,
    description: article.excerpt ?? dict.news.lead,
    path: `/news/${slug}`,
    type: "article",
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);
  const { article, untranslated } = await loadArticle(slug, locale);

  if (untranslated) {
    return (
      <Section>
        <Shell>
          <div className="mx-auto max-w-xl rounded-panel border border-slate-200 bg-white p-8 text-center">
            <Info className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-semibold text-navy">{dict.products.detail.notTranslated}</h1>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {locales
                .filter((option) => option !== locale)
                .map((option) => (
                  <Link
                    key={option}
                    href={`/${option}/news/${slug}`}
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

  if (!article) notFound();

  let related: { slug: string; title: string; cover: string | null }[] = [];
  try {
    const rows = await prisma.article.findMany({
      where: { status: "published", deletedAt: null, slug: { not: slug }, publishedAt: { lte: new Date() } },
      include: { translations: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
    });
    related = rows.flatMap((row) => {
      const translation = pickTranslation(row.translations, locale);
      if (!translation) return [];
      return [{ slug: row.slug, title: translation.title, cover: row.coverImage }];
    });
  } catch {
    related = [];
  }

  return (
    <>
      <PageHero
        eyebrow={article.category ?? dict.news.eyebrow}
        title={article.title}
        lead={article.excerpt ?? undefined}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.news, href: `/${locale}/news` }, { label: article.title }]}
        image={article.cover ?? undefined}
        imageAlt={article.title}
        compact
      />

      <Section>
        <Shell>
          <div className="mx-auto max-w-3xl">
            <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 pb-5 text-[11.5px] uppercase tracking-[0.14em] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDate(article.publishedAt, locale)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                {readingMinutes(article.content)} {dict.news.readingTime}
              </span>
              <span>{article.author}</span>
            </div>

            {article.cover ? (
              <CoverImage
                source={article.cover}
                alt={article.title}
                ratio="16 / 9"
                className="mt-6 rounded-panel"
                sizes="(max-width: 1024px) 100vw, 768px"
                priority
              />
            ) : null}

            <div
              className="prose-industrial mt-8 max-w-none"
              dangerouslySetInnerHTML={{ __html: renderRichText(article.content) }}
            />

            {article.tags.length ? (
              <div className="mt-10 border-t border-slate-200 pt-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {dict.news.tags}
                </p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {article.tags.map((tag) => (
                    <li key={tag} className="chip">
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <Link
              href={`/${locale}/news`}
              className="mt-10 inline-flex items-center gap-2 text-[12.5px] font-semibold text-slate-500 hover:text-navy"
            >
              <ArrowUpRight className="h-3.5 w-3.5 rotate-180 flip-x" aria-hidden="true" />
              {dict.news.backToNews}
            </Link>
          </div>

          {related.length ? (
            <div className="mx-auto mt-14 max-w-3xl border-t border-slate-200 pt-8">
              <h2 className="text-lg font-semibold text-navy">{dict.news.related}</h2>
              <ul className="mt-4 divide-y divide-slate-100">
                {related.map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`/${locale}/news/${item.slug}`}
                      className="flex items-center justify-between gap-4 py-3 text-[14px] text-slate-700 transition-colors hover:text-industrial-700"
                    >
                      {item.title}
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 flip-x" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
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
          __html: jsonLdScript([
            articleJsonLd({
              title: article.title,
              description: article.excerpt ?? "",
              slug: article.slug,
              locale,
              publishedAt: article.publishedAt,
              author: article.author,
            }),
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.news, url: `/${locale}/news` },
              { name: article.title, url: `/${locale}/news/${article.slug}` },
            ]),
          ]),
        }}
      />
    </>
  );
}
