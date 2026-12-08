import type { MetadataRoute } from "next";
import { locales, localeMeta } from "@/i18n/config";
import { absolute } from "@/lib/seo";
import { prisma } from "@/lib/prisma";
import { industries } from "@/content/industries";
import { productGroups } from "@/content/product-groups";

export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "",
  "/about",
  "/products",
  "/technology",
  "/quality",
  "/industries",
  "/news",
  "/gallery",
  "/exhibitions",
  "/faq",
  "/careers",
  "/cooperation",
  "/contact",
  "/quote",
];

function alternates(path: string) {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[localeMeta[locale].htmlLang] = absolute(`/${locale}${path}`);
  }
  languages["x-default"] = absolute(`/en${path}`);
  return { languages };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_PATHS) {
    for (const locale of locales) {
      entries.push({
        url: absolute(`/${locale}${path}`),
        lastModified: now,
        changeFrequency: path === "" ? "weekly" : "monthly",
        priority: path === "" ? 1 : path === "/products" || path === "/contact" ? 0.8 : 0.6,
        alternates: alternates(path),
      });
    }
  }

  for (const industry of industries) {
    for (const locale of locales) {
      entries.push({
        url: absolute(`/${locale}/industries/${industry.slug}`),
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.55,
        alternates: alternates(`/industries/${industry.slug}`),
      });
    }
  }

  let productSlugs = productGroups.map((group) => group.slug);
  let articles: { slug: string; updatedAt: Date }[] = [];
  let pages: { slug: string; updatedAt: Date }[] = [];

  try {
    const rows = await prisma.product.findMany({
      where: { status: "published", deletedAt: null },
      select: { slug: true, updatedAt: true },
    });
    if (rows.length) productSlugs = rows.map((row) => row.slug);

    articles = await prisma.article.findMany({
      where: { status: "published", deletedAt: null, publishedAt: { lte: new Date() } },
      select: { slug: true, updatedAt: true },
    });

    pages = await prisma.page.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
    });
  } catch {
    /* database unavailable at build time — static routes still published */
  }

  for (const slug of productSlugs) {
    for (const locale of locales) {
      entries.push({
        url: absolute(`/${locale}/products/${slug}`),
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: alternates(`/products/${slug}`),
      });
    }
  }

  for (const article of articles) {
    for (const locale of locales) {
      entries.push({
        url: absolute(`/${locale}/news/${article.slug}`),
        lastModified: article.updatedAt,
        changeFrequency: "yearly",
        priority: 0.5,
        alternates: alternates(`/news/${article.slug}`),
      });
    }
  }

  for (const page of pages) {
    for (const locale of locales) {
      entries.push({
        url: absolute(`/${locale}/legal/${page.slug}`),
        lastModified: page.updatedAt,
        changeFrequency: "yearly",
        priority: 0.3,
      });
    }
  }

  return entries;
}
