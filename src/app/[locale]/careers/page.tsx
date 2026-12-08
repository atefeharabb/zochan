import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GraduationCap, HardHat, Microscope } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { ContactForm } from "@/components/forms/ContactForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.careersTitle,
    description: dict.careers.lead,
    path: "/careers",
    image: "/media/production/continuous-casting-operator-1600.webp",
  });
}

export default async function CareersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  const areas = [
    { icon: HardHat, label: dict.home.hero.statCasting },
    { icon: Microscope, label: dict.home.capabilities.items.labTitle },
    { icon: GraduationCap, label: dict.about.valuesTitles.learning },
  ];

  return (
    <>
      <PageHero
        eyebrow={dict.careers.eyebrow}
        title={dict.careers.title}
        lead={dict.careers.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.careers }]}
        image="production/continuous-casting-operator"
        imageAlt={getMedia("production/continuous-casting-operator").alt[locale]}
        compact
      />

      <Section>
        <Shell>
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="rounded-panel border border-slate-200 bg-slate-50 p-6 text-[13.5px] leading-relaxed text-slate-600">
                {dict.careers.empty}
              </p>
              <ul className="mt-4 grid gap-2">
                {areas.map((area) => (
                  <li
                    key={area.label}
                    className="flex items-center gap-3 rounded-card border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-600"
                  >
                    <area.icon className="h-4 w-4 text-copper-600" aria-hidden="true" />
                    {area.label}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[11.5px] text-slate-400">{dict.careers.note}</p>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-panel border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
                <h2 className="text-xl font-semibold text-navy">{dict.careers.cta}</h2>
                <div className="mt-5">
                  <ContactForm
                    locale={locale}
                    type="career"
                    labels={{
                      name: dict.contact.fields.name,
                      company: dict.contact.fields.company,
                      email: dict.contact.fields.email,
                      phone: dict.contact.fields.phone,
                      country: dict.contact.fields.country,
                      subject: dict.contact.fields.subject,
                      message: dict.contact.fields.message,
                      consent: dict.contact.fields.consent,
                      type: dict.contact.fields.type,
                      submit: dict.actions.send,
                      sending: dict.actions.sending,
                      successTitle: dict.contact.successTitle,
                      successBody: dict.contact.successBody,
                      errorTitle: dict.contact.errorTitle,
                      errors: {
                        required: dict.forms.required,
                        invalidEmail: dict.forms.invalidEmail,
                        tooShort: dict.forms.tooShort,
                        consent: dict.forms.consentRequired,
                        generic: dict.forms.generic,
                        rateLimited: dict.forms.rateLimited,
                      },
                      types: dict.contact.types,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </Shell>
      </Section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: dict.meta.siteName, url: `/${locale}` },
              { name: dict.nav.careers, url: `/${locale}/careers` },
            ])
          ),
        }}
      />
    </>
  );
}
