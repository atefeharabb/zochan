import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Clock, Globe, Mail, MapPin, Phone } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { getSettings, mapsLink, SOCIAL_LABELS } from "@/lib/site";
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
    title: dict.seo.contactTitle,
    description: dict.contact.lead,
    path: "/contact",
    image: "/media/exhibition/metafo-2025-stand-1600.webp",
  });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);
  const settings = await getSettings();

  return (
    <>
      <PageHero
        eyebrow={dict.contact.eyebrow}
        title={dict.contact.title}
        lead={dict.contact.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.contact }]}
        image="exhibition/metafo-2025-stand"
        imageAlt={getMedia("exhibition/metafo-2025-stand").alt[locale]}
        compact
      />

      <Section>
        <Shell>
          <div className="grid gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-5">
              <div className="rounded-panel border border-slate-200 bg-navy p-6 text-white sm:p-7">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {dict.contact.infoTitle}
                </h2>
                <ul className="mt-6 space-y-5 text-[13.5px]">
                  <li className="flex gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-copper-400" aria-hidden="true" />
                    <div>
                      <p className="text-[10.5px] uppercase tracking-[0.16em] text-slate-500">{dict.contact.address}</p>
                      <p className="mt-1 leading-relaxed text-slate-200">{settings.contact.address[locale]}</p>
                      <Link
                        href={mapsLink(settings)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex text-[12px] font-medium text-copper-400 hover:text-copper-300"
                      >
                        {dict.actions.viewOnMap}
                      </Link>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-copper-400" aria-hidden="true" />
                    <div>
                      <p className="text-[10.5px] uppercase tracking-[0.16em] text-slate-500">{dict.contact.phone}</p>
                      <a href={`tel:${settings.contact.phoneDial}`} className="mt-1 block text-slate-200 hover:text-white" dir="ltr">
                        {settings.contact.phoneDisplay}
                      </a>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-copper-400" aria-hidden="true" />
                    <div>
                      <p className="text-[10.5px] uppercase tracking-[0.16em] text-slate-500">{dict.contact.email}</p>
                      <a
                        href={`mailto:${settings.contact.email}`}
                        className="mt-1 block break-all text-slate-200 hover:text-white"
                        dir="ltr"
                      >
                        {settings.contact.email}
                      </a>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Globe className="mt-0.5 h-4 w-4 shrink-0 text-copper-400" aria-hidden="true" />
                    <div>
                      <p className="text-[10.5px] uppercase tracking-[0.16em] text-slate-500">{dict.contact.website}</p>
                      <a href="https://zouchan.com" target="_blank" rel="noopener noreferrer" className="mt-1 block text-slate-200 hover:text-white" dir="ltr">
                        zouchan.com
                      </a>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-copper-400" aria-hidden="true" />
                    <div>
                      <p className="text-[10.5px] uppercase tracking-[0.16em] text-slate-500">{dict.contact.hours}</p>
                      <p className="mt-1 text-slate-200">{settings.contact.hours[locale]}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{dict.contact.hoursNote}</p>
                    </div>
                  </li>
                </ul>

                {Object.values(settings.contact.social).some(Boolean) ? (
                  <div className="mt-6 border-t border-white/10 pt-5">
                    <p className="text-[10.5px] uppercase tracking-[0.16em] text-slate-500">{dict.contact.socialTitle}</p>
                    <ul className="mt-2 flex flex-wrap gap-3">
                      {Object.entries(settings.contact.social)
                        .filter(([, url]) => Boolean(url))
                        .map(([key, url]) => (
                          <li key={key}>
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[12.5px] text-slate-300 hover:text-copper-400"
                            >
                              {SOCIAL_LABELS[key as keyof typeof SOCIAL_LABELS]}
                            </a>
                          </li>
                        ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="mt-4 overflow-hidden rounded-panel border border-slate-200">
                <div className="relative bg-slate-100 p-6">
                  <div className="pointer-events-none absolute inset-0 grid-overlay opacity-60" aria-hidden="true" />
                  <MapPin className="relative h-6 w-6 text-copper-600" aria-hidden="true" />
                  <p className="relative mt-3 text-[13.5px] font-semibold text-navy">{dict.contact.mapTitle}</p>
                  <p className="relative mt-1 text-[12.5px] text-slate-600">{dict.contact.mapNote}</p>
                  <Link
                    href={mapsLink(settings)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative mt-4 inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-navy-800"
                  >
                    {dict.actions.viewOnMap}
                  </Link>
                </div>
              </div>
            </aside>

            <div className="lg:col-span-7">
              <div className="rounded-panel border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
                <h2 className="text-xl font-semibold text-navy">{dict.contact.formTitle}</h2>
                <p className="mt-1.5 text-[13px] text-slate-500">{dict.contact.formLead}</p>
                <div className="mt-6">
                  <ContactForm
                    locale={locale}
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
              { name: dict.nav.contact, url: `/${locale}/contact` },
            ])
          ),
        }}
      />
    </>
  );
}
