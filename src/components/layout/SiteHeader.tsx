"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { LanguageButtons, LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { isActivePath, type NavItem } from "@/lib/navigation";
import { localeMeta, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

type Props = {
  locale: Locale;
  homeHref: string;
  logoLabel: string;
  nav: NavItem[];
  secondary: NavItem[];
  moreLabel: string;
  quoteLabel: string;
  quoteHref: string;
  menuLabel: string;
  closeLabel: string;
  homeLabel: string;
  languageLabel: string;
  contact: { phoneDisplay: string; phoneDial: string; email: string; address: string };
  nextLabel: string;
};

export function SiteHeader({
  locale,
  homeHref,
  logoLabel,
  nav,
  secondary,
  moreLabel,
  quoteLabel,
  quoteHref,
  menuLabel,
  closeLabel,
  homeLabel,
  languageLabel,
  contact,
  nextLabel,
}: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;
  const overlay = isHome && !scrolled;
  const mobileNav = [
    { key: "home", href: homeHref, label: homeLabel },
    ...nav,
    ...secondary,
  ];

  // The document direction must follow the language also when the visitor
  // switches language without a page reload (static hosting keeps <html>).
  useEffect(() => {
    const meta = localeMeta[locale];
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;
  }, [locale]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  const linkTone = overlay ? "text-white/80 hover:text-white" : "text-slate-600 hover:text-navy";
  const activeTone = overlay ? "text-white" : "text-navy";

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300 ease-industrial",
          overlay
            ? "bg-gradient-to-b from-navy/80 via-navy/35 to-transparent"
            : "border-b border-slate-200/80 bg-white/95 shadow-[0_1px_0_rgba(15,23,42,0.04)] backdrop-blur-md"
        )}
      >
        <div
          className={cn(
            "hidden border-b transition-colors lg:block",
            overlay ? "border-white/10" : "border-slate-100"
          )}
        >
          <div className="shell flex h-9 items-center justify-between text-[11.5px]">
            <div className={cn("flex items-center gap-6", overlay ? "text-white/70" : "text-slate-500")}>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-copper-500" aria-hidden="true" />
                {contact.address}
              </span>
              <a
                href={`tel:${contact.phoneDial}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-copper-500"
                dir="ltr"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {contact.phoneDisplay}
              </a>
              <a
                href={`mailto:${contact.email}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-copper-500"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {contact.email}
              </a>
            </div>
            <LanguageSwitcher locale={locale} label={languageLabel} variant={overlay ? "dark" : "light"} />
          </div>
        </div>

        <div className="shell flex h-[72px] items-center justify-between gap-4">
          <Logo href={homeHref} label={logoLabel} variant={overlay ? "light" : "dark"} />

          <nav className="hidden items-center gap-1 lg:flex" aria-label={logoLabel}>
            {nav.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors",
                    active ? activeTone : linkTone
                  )}
                >
                  {item.label}
                  {active ? (
                    <span className="absolute inset-x-3 -bottom-0.5 h-px bg-copper-500" aria-hidden="true" />
                  ) : null}
                </Link>
              );
            })}
            {secondary.length ? (
              <div
                className="relative"
                onMouseEnter={() => setMoreOpen(true)}
                onMouseLeave={() => setMoreOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setMoreOpen((open) => !open)}
                  aria-expanded={moreOpen}
                  aria-haspopup="true"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors",
                    linkTone
                  )}
                >
                  {moreLabel}
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <AnimatePresence>
                  {moreOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.16 }}
                      className="absolute end-0 top-full mt-1 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
                    >
                      {secondary.map((item) => (
                        <Link
                          key={item.key}
                          href={item.href}
                          className="block rounded-lg px-3 py-2 text-[13.5px] text-slate-600 transition-colors hover:bg-slate-50 hover:text-navy"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            ) : null}
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher
              locale={locale}
              label={languageLabel}
              variant={overlay ? "dark" : "light"}
              className="lg:hidden"
            />
            <ButtonLink
              href={quoteHref}
              variant="copper"
              size="sm"
              className="hidden h-10 px-4 sm:inline-flex"
            >
              {quoteLabel}
              <ArrowUpRight className="h-4 w-4 flip-x" aria-hidden="true" />
            </ButtonLink>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={menuLabel}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors lg:hidden",
                overlay
                  ? "border-white/25 text-white hover:bg-white/10"
                  : "border-slate-300 text-navy hover:bg-slate-50"
              )}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex flex-col bg-navy text-white lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={menuLabel}
          >
            <div className="pointer-events-none absolute inset-0 hex-pattern opacity-[0.18]" aria-hidden="true" />
            <div className="relative flex h-[72px] shrink-0 items-center justify-between px-5">
              <Logo href={homeHref} label={logoLabel} variant="light" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={closeLabel}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="relative flex-1 overflow-y-auto px-5 pb-8" aria-label={logoLabel}>
              <ul className="divide-y divide-white/10 border-y border-white/10">
                {mobileNav.map((item, index) => (
                  <motion.li
                    key={item.key}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.03 * index, duration: 0.3 }}
                  >
                    <Link
                      href={item.href}
                      className="flex items-center justify-between py-3.5 text-[17px] font-medium text-white/90 transition-colors hover:text-copper-400"
                    >
                      <span>{item.label}</span>
                      <span className="text-[11px] tabular-nums text-white/30">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </Link>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-7 space-y-3">
                <ButtonLink href={quoteHref} variant="copper" size="lg" className="w-full">
                  {quoteLabel}
                  <ArrowUpRight className="h-4 w-4 flip-x" aria-hidden="true" />
                </ButtonLink>
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">{nextLabel}</p>
                <LanguageButtons locale={locale} label={languageLabel} />
              </div>

              <div className="mt-8 space-y-2 text-sm text-white/60">
                <a href={`tel:${contact.phoneDial}`} className="flex items-center gap-2" dir="ltr">
                  <Phone className="h-4 w-4 text-copper-500" aria-hidden="true" />
                  {contact.phoneDisplay}
                </a>
                <a href={`mailto:${contact.email}`} className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-copper-500" aria-hidden="true" />
                  {contact.email}
                </a>
                <span className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-copper-500" aria-hidden="true" />
                  {contact.address}
                </span>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
