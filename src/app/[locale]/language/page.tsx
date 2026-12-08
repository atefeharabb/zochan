import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LanguageGateway } from "@/components/entry/LanguageGateway";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.language.switch,
    description: dict.language.changeAnytime,
    path: "/language",
    noIndex: true,
  });
}

export default async function LanguagePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = await getDictionary(locale);

  return (
    <LanguageGateway
      current={locale}
      title={dict.language.welcome}
      subtitle={dict.language.subtitle}
      hint={dict.language.changeAnytime}
      chooseLabel={dict.language.choose}
      company={dict.meta.siteName}
      location="Mashhad · Iran"
    />
  );
}
