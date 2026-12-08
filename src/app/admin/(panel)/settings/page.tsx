import type { Metadata } from "next";
import Link from "next/link";
import { Save } from "lucide-react";
import { requirePermission } from "@/server/auth";
import { getSettings } from "@/lib/site";
import { saveSettingsAction } from "@/app/admin/actions/settings";
import { locales, localeMeta } from "@/i18n/config";
import { media } from "@/content/media";
import { Banner } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

const TABS = [
  { key: "contact", label: "Contact" },
  { key: "company", label: "Company" },
  { key: "features", label: "Modules" },
  { key: "stats", label: "Statistics" },
  { key: "seo", label: "SEO" },
  { key: "notifications", label: "Email" },
] as const;

const FEATURES = [
  ["quote", "Quote requests"],
  ["news", "News & articles"],
  ["gallery", "Gallery"],
  ["exhibitions", "Exhibitions"],
  ["faq", "FAQ"],
  ["careers", "Careers"],
  ["cooperation", "Cooperation & agency"],
] as const;

function SaveButton() {
  return (
    <button
      type="submit"
      className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-navy-800"
    >
      <Save className="h-4 w-4" aria-hidden="true" /> Save changes
    </button>
  );
}

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string; saved?: string; error?: string }>;
}) {
  await requirePermission("settings.manage");
  const { group, saved, error } = await searchParams;
  const active = TABS.some((tab) => tab.key === group) ? (group as string) : "contact";

  const settings = await getSettings();

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Platform</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Site settings</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Every public value on the site is editable here. Nothing is hard-coded into the design.
        </p>
      </header>

      <Banner ok message={saved ? "Settings saved." : undefined} />
      <Banner message={error ? `Could not save: ${error}` : undefined} />

      <nav className="hide-scrollbar flex gap-1.5 overflow-x-auto border-b border-slate-200 pb-2">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/settings?group=${tab.key}`}
            className={`shrink-0 rounded-lg px-3.5 py-2 text-[12.5px] font-medium ${
              active === tab.key ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {active === "contact" ? (
        <form action={saveSettingsAction} className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <input type="hidden" name="group" value="contact" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="phoneDisplay">
                Phone (display)
              </label>
              <input id="phoneDisplay" name="phoneDisplay" defaultValue={settings.contact.phoneDisplay} className="admin-input" dir="ltr" />
            </div>
            <div>
              <label className="admin-label" htmlFor="phoneDial">
                Phone (dial / E.164)
              </label>
              <input id="phoneDial" name="phoneDial" defaultValue={settings.contact.phoneDial} className="admin-input" dir="ltr" />
            </div>
            <div>
              <label className="admin-label" htmlFor="email">
                Public email
              </label>
              <input id="email" name="email" type="email" defaultValue={settings.contact.email} className="admin-input" dir="ltr" />
            </div>
            <div>
              <label className="admin-label" htmlFor="mapsQuery">
                Google Maps search query
              </label>
              <input id="mapsQuery" name="mapsQuery" defaultValue={settings.contact.mapsQuery} className="admin-input" dir="ltr" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {locales.map((locale) => (
              <div key={locale}>
                <label className="admin-label" htmlFor={`address_${locale}`}>
                  Address ({localeMeta[locale].short})
                </label>
                <textarea
                  id={`address_${locale}`}
                  name={`address_${locale}`}
                  defaultValue={settings.contact.address[locale]}
                  rows={2}
                  className="admin-input"
                  dir={localeMeta[locale].dir}
                />
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {locales.map((locale) => (
              <div key={locale}>
                <label className="admin-label" htmlFor={`hours_${locale}`}>
                  Opening hours ({localeMeta[locale].short})
                </label>
                <input
                  id={`hours_${locale}`}
                  name={`hours_${locale}`}
                  defaultValue={settings.contact.hours[locale]}
                  className="admin-input"
                  dir={localeMeta[locale].dir}
                />
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            {(["linkedin", "instagram", "telegram", "whatsapp"] as const).map((network) => (
              <div key={network}>
                <label className="admin-label" htmlFor={`social_${network}`}>
                  {network}
                </label>
                <input
                  id={`social_${network}`}
                  name={`social_${network}`}
                  defaultValue={settings.contact.social[network]}
                  className="admin-input"
                  dir="ltr"
                  placeholder="https://"
                />
              </div>
            ))}
          </div>
          <p className="text-[10.5px] text-slate-400">
            Empty social links are hidden across the site — no placeholder icons.
          </p>
          <SaveButton />
        </form>
      ) : null}

      {active === "company" ? (
        <form action={saveSettingsAction} className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <input type="hidden" name="group" value="company" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="admin-label" htmlFor="registrationNumber">
                Registration number
              </label>
              <input
                id="registrationNumber"
                name="registrationNumber"
                defaultValue={settings.company.registrationNumber}
                className="admin-input"
                dir="ltr"
              />
            </div>
            <div>
              <label className="admin-label" htmlFor="nationalId">
                National ID
              </label>
              <input id="nationalId" name="nationalId" defaultValue={settings.company.nationalId} className="admin-input" dir="ltr" />
            </div>
            <div>
              <label className="admin-label" htmlFor="foundedNote">
                Founding note (only if verified)
              </label>
              <input
                id="foundedNote"
                name="foundedNote"
                defaultValue={settings.company.foundedNote}
                className="admin-input"
                placeholder="e.g. Established 1370 (1991)"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {locales.map((locale) => (
              <div key={locale}>
                <label className="admin-label" htmlFor={`legalName_${locale}`}>
                  Legal name ({localeMeta[locale].short})
                </label>
                <input
                  id={`legalName_${locale}`}
                  name={`legalName_${locale}`}
                  defaultValue={settings.company.legalName[locale]}
                  className="admin-input"
                  dir={localeMeta[locale].dir}
                />
              </div>
            ))}
          </div>
          <SaveButton />
        </form>
      ) : null}

      {active === "features" ? (
        <form action={saveSettingsAction} className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <input type="hidden" name="group" value="features" />
          <p className="text-[12.5px] text-slate-500">
            Disabled modules disappear from navigation, the footer and the sitemap. Content is preserved.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {FEATURES.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 text-[12.5px] text-slate-700">
                <input
                  type="checkbox"
                  name={key}
                  defaultChecked={settings.features[key]}
                  className="h-4 w-4 rounded border-slate-300"
                />
                {label}
              </label>
            ))}
          </div>
          <SaveButton />
        </form>
      ) : null}

      {active === "stats" ? (
        <form action={saveSettingsAction} className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <input type="hidden" name="group" value="stats" />
          <label className="flex items-start gap-2.5 rounded-lg bg-amber-50 p-3 text-[12px] text-amber-800">
            <input type="checkbox" name="enabled" defaultChecked={settings.stats.enabled} className="mt-0.5 h-4 w-4 rounded border-amber-300" />
            <span>
              Publish the statistics band on the homepage. Leave disabled until the company confirms verified figures —
              this project never invents capacity, headcount or export numbers.
            </span>
          </label>

          <div className="space-y-3">
            {[0, 1, 2, 3].map((index) => {
              const item = settings.stats.items[index];
              return (
                <div key={index} className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-6">
                  <input
                    name={`stat_${index}_value`}
                    defaultValue={item?.value ?? ""}
                    placeholder="Value"
                    className="admin-input"
                    dir="ltr"
                    aria-label={`Statistic ${index + 1} value`}
                  />
                  <input
                    name={`stat_${index}_suffix`}
                    defaultValue={item?.suffix ?? ""}
                    placeholder="Suffix"
                    className="admin-input"
                    dir="ltr"
                    aria-label={`Statistic ${index + 1} suffix`}
                  />
                  {locales.map((locale) => (
                    <input
                      key={locale}
                      name={`stat_${index}_label_${locale}`}
                      defaultValue={item?.label[locale] ?? ""}
                      placeholder={`Label ${localeMeta[locale].short}`}
                      className="admin-input"
                      dir={localeMeta[locale].dir}
                      aria-label={`Statistic ${index + 1} label ${locale}`}
                    />
                  ))}
                </div>
              );
            })}
          </div>
          <p className="text-[10.5px] text-slate-400">
            A row is published only when it has an English label and a value. Empty rows are ignored.
          </p>
          <SaveButton />
        </form>
      ) : null}

      {active === "seo" ? (
        <form action={saveSettingsAction} className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <input type="hidden" name="group" value="seo" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="googleSiteVerification">
                Google site verification token
              </label>
              <input
                id="googleSiteVerification"
                name="googleSiteVerification"
                defaultValue={settings.seo.googleSiteVerification}
                className="admin-input"
                dir="ltr"
              />
            </div>
            <div>
              <label className="admin-label" htmlFor="ogImage">
                Default social share image
              </label>
              <select id="ogImage" name="ogImage" defaultValue={settings.seo.ogImage} className="admin-input">
                {Object.values(media).map((entry) => (
                  <option key={entry.key} value={entry.sources[entry.sources.length - 1].path}>
                    {entry.key}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <SaveButton />
        </form>
      ) : null}

      {active === "notifications" ? (
        <form action={saveSettingsAction} className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <input type="hidden" name="group" value="notifications" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="salesEmail">
                Sales inbox for new requests
              </label>
              <input id="salesEmail" name="salesEmail" type="email" defaultValue={settings.notifications.salesEmail} className="admin-input" dir="ltr" />
            </div>
            <label className="flex items-end gap-2 pb-2.5 text-[12.5px] text-slate-600">
              <input
                type="checkbox"
                name="sendCustomerConfirmation"
                defaultChecked={settings.notifications.sendCustomerConfirmation}
                className="h-4 w-4 rounded border-slate-300"
              />
              Send the buyer a localized confirmation
            </label>
          </div>
          <p className="rounded-lg bg-slate-50 p-3 text-[11.5px] leading-relaxed text-slate-500">
            SMTP credentials live in environment variables (<code>SMTP_HOST</code>, <code>SMTP_PORT</code>,{" "}
            <code>SMTP_USER</code>, <code>SMTP_PASSWORD</code>, <code>SMTP_FROM_EMAIL</code>). When they are absent the site keeps
            accepting requests and skips email delivery without failing.
          </p>
          <SaveButton />
        </form>
      ) : null}
    </div>
  );
}
