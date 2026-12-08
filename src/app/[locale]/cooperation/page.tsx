import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Handshake, PackageSearch, Wrench } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isLocale, type Locale } from "@/i18n/config";
import { buildMetadata, jsonLdScript, breadcrumbJsonLd } from "@/lib/seo";
import { getMedia } from "@/content/media";
import { PageHero } from "@/components/ui/PageHero";
import { Section, Shell } from "@/components/ui/Section";
import { ContactForm } from "@/components/forms/ContactForm";
import { Reveal } from "@/components/ui/Reveal";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : "en";
  const dict = await getDictionary(resolved);
  return buildMetadata({
    locale: resolved,
    title: dict.seo.cooperationTitle,
    description: dict.cooperation.lead,
    path: "/cooperation",
    image: "/media/exhibition/team-brandwall-1600.webp",
  });
}

export default async function CooperationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = await getDictionary(locale);

  const points = [
    { icon: Handshake, title: dict.cooperation.points.distribution, body: dict.cooperation.points.distributionBody },
    { icon: PackageSearch, title: dict.cooperation.points.supply, body: dict.cooperation.points.supplyBody },
    { icon: Wrench, title: dict.cooperation.points.technical, body: dict.cooperation.points.technicalBody },
  ];

  return (
    <>
      <PageHero
        eyebrow={dict.cooperation.eyebrow}
        title={dict.cooperation.title}
        lead={dict.cooperation.lead}
        homeLabel={`/${locale}`}
        crumbs={[{ label: dict.nav.cooperation }]}
        image="exhibition/team-brandwall"
        imageAlt={getMedia("exhibition/team-brandwall").alt[locale]}
        compact
      />

      <Section>
        <Shell>
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <ul className="space-y-3">
                {points.map((point, index) => (
                  <Reveal as="li" key={point.title} delay={index * 0.06}>
                    <div className="flex gap-4 rounded-card border border-slate-200 bg-white p-5">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-industrial-600">
                        <point.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="text-[14.5px] font-semibold text-navy">{point.title}</h2>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{point.body}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-panel border border-slate-200 bg-white p-5 shadow-panel sm:p-7">
                <h2 className="text-xl font-semibold text-navy">{dict.cooperation.formTitle}</h2>
                <p className="mt-1.5 text-[13px] text-slate-500">{dict.cooperation.formLead}</p>
                <div className="mt-6">
                  <ContactForm
                    locale={locale}
                    type="cooperation"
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
                      successBody: dict.cooperation.success,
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
              { name: dict.nav.cooperation, url: `/${locale}/cooperation` },
            ])
          ),
        }}
      />
    </>
  );
}
