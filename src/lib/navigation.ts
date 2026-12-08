import type { Dictionary } from "@/i18n/dictionaries/fa";
import type { FeatureSettings } from "@/lib/site";
import type { Locale } from "@/i18n/config";

export type NavItem = { key: string; href: string; label: string };

export function primaryNav(locale: Locale, dict: Dictionary, features: FeatureSettings): NavItem[] {
  const base = `/${locale}`;
  const items: NavItem[] = [
    { key: "about", href: `${base}/about`, label: dict.nav.about },
    { key: "products", href: `${base}/products`, label: dict.nav.products },
    { key: "technology", href: `${base}/technology`, label: dict.nav.technology },
    { key: "quality", href: `${base}/quality`, label: dict.nav.quality },
    { key: "industries", href: `${base}/industries`, label: dict.nav.industries },
  ];
  if (features.news) items.push({ key: "news", href: `${base}/news`, label: dict.nav.news });
  items.push({ key: "contact", href: `${base}/contact`, label: dict.nav.contact });
  return items;
}

export function secondaryNav(locale: Locale, dict: Dictionary, features: FeatureSettings): NavItem[] {
  const base = `/${locale}`;
  const items: NavItem[] = [];
  if (features.gallery) items.push({ key: "gallery", href: `${base}/gallery`, label: dict.nav.gallery });
  if (features.exhibitions)
    items.push({ key: "exhibitions", href: `${base}/exhibitions`, label: dict.nav.exhibitions });
  if (features.faq) items.push({ key: "faq", href: `${base}/faq`, label: dict.nav.faq });
  if (features.careers) items.push({ key: "careers", href: `${base}/careers`, label: dict.nav.careers });
  if (features.cooperation)
    items.push({ key: "cooperation", href: `${base}/cooperation`, label: dict.nav.cooperation });
  items.push({ key: "settings", href: `${base}/settings`, label: dict.nav.settings });
  return items;
}

export function footerNav(locale: Locale, dict: Dictionary): NavItem[] {
  const base = `/${locale}`;
  return [
    { key: "about", href: `${base}/about`, label: dict.nav.about },
    { key: "technology", href: `${base}/technology`, label: dict.nav.technology },
    { key: "quality", href: `${base}/quality`, label: dict.nav.quality },
    { key: "industries", href: `${base}/industries`, label: dict.nav.industries },
    { key: "news", href: `${base}/news`, label: dict.nav.news },
    { key: "contact", href: `${base}/contact`, label: dict.nav.contact },
  ];
}

export function legalNav(locale: Locale, dict: Dictionary): NavItem[] {
  return [
    { key: "privacy", href: `/${locale}/legal/privacy`, label: dict.footer.privacy },
    { key: "terms", href: `/${locale}/legal/terms`, label: dict.footer.terms },
    { key: "faq", href: `/${locale}/faq`, label: dict.nav.faq },
    { key: "sitemap", href: "/sitemap.xml", label: dict.footer.sitemap },
  ];
}

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
