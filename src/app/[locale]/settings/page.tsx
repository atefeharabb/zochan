import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/site";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { PreferencesPanel } from "@/components/settings/PreferencesPanel";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.settings.title,
    description: dict.settings.lead,
    path: "/settings",
    noIndex: true,
  });
}

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);
  const settings = await getSettings();

  return (
    <>
      <PageHero
        eyebrow={dict.settings.eyebrow}
        title={dict.settings.title}
        lead={dict.settings.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.settings }]}
        compact
      />

      <Section>
        <Shell>
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <PreferencesPanel locale={locale} dict={dict} />
            </div>
            <aside className="lg:col-span-4">
              <div className="rounded-panel border border-slate-200 bg-slate-50 p-6">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {dict.settings.contactTitle}
                </h2>
                <p className="mt-2 text-[12.5px] leading-relaxed text-slate-600">{dict.settings.contactBody}</p>
                <dl className="mt-4 space-y-2 text-[12.5px] text-slate-600">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.14em] text-slate-400">{dict.contact.email}</dt>
                    <dd>
                      <a href={`mailto:${settings.contact.email}`} className="break-all hover:text-navy" dir="ltr">
                        {settings.contact.email}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.14em] text-slate-400">{dict.contact.phone}</dt>
                    <dd>
                      <a href={`tel:${settings.contact.phoneDial}`} className="hover:text-navy" dir="ltr">
                        {settings.contact.phoneDisplay}
                      </a>
                    </dd>
                  </div>
                </dl>
                <Link
                  href={`/${locale}/contact`}
                  className="mt-5 inline-flex items-center gap-2 text-[12.5px] font-semibold text-industrial-700 hover:text-copper-600"
                >
                  {dict.actions.contactUs}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-4 rounded-panel border border-slate-200 bg-white p-5">
                <p className="text-[11.5px] leading-relaxed text-slate-500">{dict.language.changeAnytime}</p>
              </div>
            </aside>
          </div>
        </Shell>
      </Section>
    </>
  );
}
