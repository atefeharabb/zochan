import Link from "next/link";
import { ArrowUpRight, Linkedin, Instagram, Send, MessageCircle, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { footerNav, legalNav, type NavItem } from "@/lib/navigation";
import type { Dictionary } from "@/i18n/dictionaries/fa";
import type { Locale } from "@/i18n/config";
import type { SiteSettings } from "@/lib/site";
import { SOCIAL_LABELS } from "@/lib/site";
import { cn } from "@/lib/utils";

const SOCIAL_ICONS = {
  linkedin: Linkedin,
  instagram: Instagram,
  telegram: Send,
  whatsapp: MessageCircle,
} as const;

export function SiteFooter({
  locale,
  dict,
  settings,
  productLinks,
}: {
  locale: Locale;
  dict: Dictionary;
  settings: SiteSettings;
  productLinks: NavItem[];
}) {
  const year = new Date().getFullYear();
  const socials = Object.entries(settings.contact.social).filter(([, url]) => Boolean(url));
  const links = footerNav(locale, dict);
  const legal = legalNav(locale, dict);

  return (
    <footer className="relative overflow-hidden bg-navy text-slate-400">
      <div className="pointer-events-none absolute inset-0 bg-copper-sheen opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 hex-pattern opacity-[0.07]" aria-hidden="true" />

      <div className="shell relative">
        <div className="grid gap-12 py-14 lg:grid-cols-12 lg:gap-8 lg:py-16">
          <div className="lg:col-span-4">
            <Logo href={`/${locale}`} variant="light" label={dict.meta.siteName} />
            <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-slate-400">{dict.footer.about}</p>

            <dl className="mt-6 space-y-2 text-[12.5px]">
              <div className="flex gap-2">
                <dt className="text-slate-500">{dict.footer.registered}:</dt>
                <dd className="text-slate-300" dir="ltr">{settings.company.registrationNumber}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-slate-500">{dict.footer.nationalId}:</dt>
                <dd className="text-slate-300" dir="ltr">{settings.company.nationalId}</dd>
              </div>
            </dl>

            {socials.length ? (
              <div className="mt-6">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  {dict.footer.followUs}
                </p>
                <ul className="mt-3 flex gap-2">
                  {socials.map(([key, url]) => {
                    const Icon = SOCIAL_ICONS[key as keyof typeof SOCIAL_ICONS];
                    return (
                      <li key={key}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={SOCIAL_LABELS[key as keyof typeof SOCIAL_LABELS]}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-copper-500 hover:text-copper-400"
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white">
              {dict.footer.quickLinks}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {links.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className="text-[13.5px] text-slate-400 transition-colors hover:text-copper-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white">
              {dict.footer.productsTitle}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {productLinks.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-[13.5px] text-slate-400 transition-colors hover:text-copper-400"
                  >
                    {item.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white">
              {dict.footer.contactTitle}
            </h3>
            <ul className="mt-4 space-y-3 text-[13px]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-copper-500" aria-hidden="true" />
                <span>{settings.contact.address[locale]}</span>
              </li>
              <li>
                <a
                  href={`tel:${settings.contact.phoneDial}`}
                  className="flex items-center gap-2.5 transition-colors hover:text-copper-400"
                  dir="ltr"
                >
                  <Phone className="h-4 w-4 shrink-0 text-copper-500" aria-hidden="true" />
                  {settings.contact.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.contact.email}`}
                  className="flex items-center gap-2.5 break-all transition-colors hover:text-copper-400"
                >
                  <Mail className="h-4 w-4 shrink-0 text-copper-500" aria-hidden="true" />
                  {settings.contact.email}
                </a>
              </li>
            </ul>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              <span className="text-[10.5px] uppercase tracking-[0.2em] text-slate-500">{dict.footer.language}</span>
              <LanguageSwitcher locale={locale} label={dict.language.switch} variant="dark" />
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-6 text-[12px] text-slate-500">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {year} {settings.company.legalName[locale]}. {dict.footer.rights}
            </p>
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {legal.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className={cn("transition-colors hover:text-slate-300")}
                    {...(item.key === "sitemap" ? { target: "_blank", rel: "noopener" } : {})}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {/* The developer credit is fixed: the editor must not change or remove it. */}
          <p
            data-cms-skip
            className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/5 pt-4 text-[12px] text-slate-500"
          >
            <span>{dict.footer.credit}</span>
            <span aria-hidden="true" className="text-slate-600">
              —
            </span>
            <span>{dict.footer.creditContact}</span>
            <a
              href="mailto:velnixdigitall@gmail.com"
              dir="ltr"
              className="text-slate-400 transition-colors hover:text-copper-400"
            >
              velnixdigitall@gmail.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
