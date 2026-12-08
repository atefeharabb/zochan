import type { Metadata } from "next";
import { locales, localeMeta, type Locale } from "@/i18n/config";
import type { SiteSettings } from "@/lib/site";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

const ASSET_BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

export function absolute(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl()}${ASSET_BASE}${clean}`;
}

export function localizedAlternates(path: string, locale: Locale): Record<string, string> {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const languages: Record<string, string> = {};
  for (const option of locales) {
    languages[localeMeta[option].htmlLang] = absolute(`/${option}${clean === "/" ? "" : clean}`);
  }
  languages["x-default"] = absolute(`/en${clean === "/" ? "" : clean}`);
  return languages;
}

export function buildMetadata({
  locale,
  title,
  description,
  path,
  image,
  type = "website",
  noIndex = false,
  keywords,
}: {
  locale: Locale;
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
  noIndex?: boolean;
  keywords?: string;
}): Metadata {
  const url = absolute(`/${locale}${path === "/" ? "" : path}`);
  const ogImage = image ? absolute(image) : absolute("/media/products/tubes-blue-1600.webp");
  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: url,
      languages: localizedAlternates(path, locale),
    },
    openGraph: {
      type,
      url,
      siteName: "Zouchan Copper Industries",
      title,
      description,
      locale: localeMeta[locale].ogLocale,
      images: [{ url: ogImage, width: 1600, height: 900, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export function organizationJsonLd(settings: SiteSettings, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": absolute("/#organization"),
    name: locale === "fa" ? "صنایع مس ذوچن" : "Zouchan Copper Industries",
    legalName: settings.company.legalName[locale],
    url: absolute(`/${locale}`),
    logo: absolute("/favicon.svg"),
    email: settings.contact.email,
    telephone: settings.contact.phoneDial,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.contact.address.en,
      addressLocality: "Mashhad",
      addressRegion: "Razavi Khorasan",
      addressCountry: "IR",
    },
    description:
      locale === "fa"
        ? "تولیدکننده مقاطع آلیاژی مس، برنج، برنز و آلومینیوم برنز با فناوری ریخته‌گری مداوم افقی."
        : locale === "tr"
          ? "Yatay sürekli döküm teknolojisiyle bakır alaşım kesitleri, pirinç, bronz ve alüminyum bronz üreticisi."
          : "Manufacturer of copper alloy sections, brass, bronze and aluminium bronze using horizontal continuous casting.",
    sameAs: Object.values(settings.contact.social).filter(Boolean),
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : absolute(item.url),
    })),
  };
}

export function productJsonLd({
  name,
  description,
  slug,
  locale,
  image,
  category,
}: {
  name: string;
  description: string;
  slug: string;
  locale: Locale;
  image?: string;
  category?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    category,
    image: image ? [absolute(image)] : undefined,
    url: absolute(`/${locale}/products/${slug}`),
    brand: { "@type": "Brand", name: "Zouchan Copper Industries" },
    manufacturer: { "@id": absolute("/#organization") },
  };
}

export function articleJsonLd({
  title,
  description,
  slug,
  locale,
  image,
  publishedAt,
  author,
}: {
  title: string;
  description: string;
  slug: string;
  locale: Locale;
  image?: string;
  publishedAt: Date;
  author: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    image: image ? [absolute(image)] : undefined,
    datePublished: publishedAt.toISOString(),
    dateModified: publishedAt.toISOString(),
    author: { "@type": "Person", name: author },
    publisher: { "@id": absolute("/#organization") },
    mainEntityOfPage: absolute(`/${locale}/news/${slug}`),
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
