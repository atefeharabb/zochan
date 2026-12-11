import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales, localeMeta, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { getSettings } from "@/lib/site";
import { prisma } from "@/lib/prisma";
import { pickTranslation } from "@/lib/utils";
import { primaryNav, secondaryNav, type NavItem } from "@/lib/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { FloatingActions } from "@/components/layout/FloatingActions";
import { productGroups } from "@/content/product-groups";
import { buildMetadata, jsonLdScript, organizationJsonLd, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved: Locale = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return {
    ...buildMetadata({
      locale: resolved,
      title: dict.seo.homeTitle,
      description: dict.seo.homeDescription,
      path: "/",
      keywords: dict.meta.keywords,
    }),
    title: { default: dict.seo.homeTitle, template: `%s | ${dict.meta.siteName}` },
    metadataBase: new URL(siteUrl()),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;

  const dict = await getDictionary(locale);
  const settings = await getSettings();

  let productLinks: NavItem[] = [];
  try {
    const products = await prisma.product.findMany({
      where: { status: "published", deletedAt: null },
      include: { translations: true },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 5,
    });
    productLinks = products
      .map((product) => {
        const translation = pickTranslation(product.translations, locale);
        if (!translation) return null;
        return {
          key: product.id,
          href: `/${locale}/products/${product.slug}`,
          label: translation.name,
        } satisfies NavItem;
      })
      .filter((item): item is NavItem => Boolean(item));
  } catch {
    productLinks = [];
  }

  if (productLinks.length === 0) {
    productLinks = productGroups.map((group) => ({
      key: group.slug,
      href: `/${locale}/products/${group.slug}`,
      label: group.name[locale],
    }));
  }

  const nav = primaryNav(locale, dict, settings.features);
  const secondary = secondaryNav(locale, dict, settings.features);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        locale={locale}
        homeHref={`/${locale}`}
        logoLabel={dict.meta.siteName}
        nav={nav}
        secondary={secondary}
        moreLabel={dict.common.more}
        quoteLabel={dict.nav.quote}
        quoteHref={`/${locale}/quote`}
        menuLabel={dict.nav.openMenu}
        closeLabel={dict.nav.close}
        homeLabel={dict.nav.home}
        languageLabel={dict.language.switcherLabel}
        nextLabel={dict.language.choose}
        contact={{
          phoneDisplay: settings.contact.phoneDisplay,
          phoneDial: settings.contact.phoneDial,
          email: settings.contact.email,
          address: settings.contact.address[locale],
        }}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter locale={locale} dict={dict} settings={settings} productLinks={productLinks} />
      {/* Applies the text and image changes saved in the PHP admin panel. */}
      <script src="/cms.js" defer />
      <FloatingActions
        locale={locale}
        backToTopLabel={dict.actions.backToTop}
        contactLabel={dict.actions.quickContact}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd(settings, locale)) }}
      />
    </div>
  );
}
