"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { getMedia } from "@/content/media";
import { LANGUAGE_COOKIE, locales, localeMeta, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

type Props = {
  current?: Locale | null;
  title: string;
  subtitle: string;
  hint: string;
  chooseLabel: string;
  company: string;
  location: string;
};

export function LanguageGateway({ current = null, title, subtitle, hint, chooseLabel, company, location }: Props) {
  const heroSources = getMedia("production/twin-stream-pour").sources;
  const heroImage = heroSources[heroSources.length - 1]?.path ?? "";
  const router = useRouter();
  const [selected, setSelected] = useState<Locale | null>(current);
  const [pending, setPending] = useState<Locale | null>(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANGUAGE_COOKIE);
      if (stored && locales.includes(stored as Locale) && !current) setSelected(stored as Locale);
    } catch {
      /* ignore */
    }
  }, [current]);

  async function choose(locale: Locale) {
    setSelected(locale);
    setPending(locale);
    try {
      await fetch("/api/language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      window.localStorage.setItem(LANGUAGE_COOKIE, locale);
    } catch {
      /* navigation still proceeds */
    }
    router.push(`/${locale}`);
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-navy text-white">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30"
        style={{ backgroundImage: `url(${heroImage})` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-navy/80 via-navy/92 to-navy" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 hex-pattern opacity-[0.13]" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -end-40 -top-40 h-[560px] w-[560px] rounded-full bg-copper-500/20 blur-[140px]"
        aria-hidden="true"
      />

      <header className="relative z-10 flex items-center justify-between px-6 py-6 sm:px-10">
        <div className="flex items-center gap-3">
          <LogoMark className="h-9 w-9 text-white" />
          <div className="leading-none">
            <p className="text-[15px] font-semibold uppercase tracking-[0.22em] text-white">Zouchan</p>
            <p className="mt-1 text-[8.5px] uppercase tracking-[0.28em] text-slate-400">Copper Industries</p>
          </div>
        </div>
        <p className="hidden text-[10px] uppercase tracking-[0.24em] text-slate-500 sm:block">{location}</p>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="text-center"
          >
            <p className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-copper-500" aria-hidden="true" />
              {company}
            </p>

            <h1 lang="fa" dir="rtl" className="mt-7 font-display text-[30px] font-semibold leading-tight text-white sm:text-[42px]">
              {title}
            </h1>
            <p lang="fa" dir="rtl" className="mt-3 text-sm text-slate-300 sm:text-base">
              {subtitle}
            </p>
            <p lang="en" className="mt-1 text-[12.5px] text-slate-500">
              Welcome to Zouchan — please select your language.
            </p>
            <p lang="tr" className="text-[12.5px] text-slate-500">
              Zouchan dünyasına hoş geldiniz — lütfen dilinizi seçin.
            </p>
          </motion.div>

          <ul className="mt-10 grid gap-3 sm:grid-cols-3" aria-label={chooseLabel}>
            {locales.map((locale, index) => {
              const meta = localeMeta[locale];
              const active = selected === locale;
              return (
                <motion.li
                  key={locale}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08 * index, ease: "easeOut" }}
                >
                  <button
                    type="button"
                    onClick={() => choose(locale)}
                    disabled={pending !== null}
                    lang={meta.htmlLang}
                    dir={meta.dir}
                    aria-pressed={active}
                    className={cn(
                      "group relative flex w-full flex-col items-start gap-5 overflow-hidden rounded-panel border p-6 text-start transition-all duration-300 ease-industrial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400 focus-visible:ring-offset-2 focus-visible:ring-offset-navy",
                      active
                        ? "border-copper-500/70 bg-white/10"
                        : "border-white/12 bg-white/[0.04] hover:-translate-y-1 hover:border-white/30 hover:bg-white/[0.08]"
                    )}
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-copper-500/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                    <span className="flex w-full items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
                        {meta.short}
                      </span>
                      {active ? (
                        <Check className="h-4 w-4 text-copper-400" aria-hidden="true" />
                      ) : (
                        <ArrowRight className="h-4 w-4 text-slate-500 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="text-2xl font-semibold text-white">{meta.nativeName}</span>
                      <span className="text-[12px] text-slate-400">
                        {meta.englishName} · {meta.dir.toUpperCase()}
                      </span>
                    </span>
                    <span className="inline-flex min-h-[18px] items-center gap-2 text-[12px] font-medium text-slate-300">
                      {pending === locale ? (
                        <>
                          <span
                            className="h-3 w-3 animate-spin rounded-full border border-white/30 border-t-white"
                            aria-hidden="true"
                          />
                          <span className="opacity-80">…</span>
                        </>
                      ) : (
                        <span className="text-slate-500">{meta.englishName}</span>
                      )}
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>

          <p className="mt-6 text-center text-[11.5px] text-slate-500">{hint}</p>
        </div>
      </main>

      <footer className="relative z-10 flex items-center justify-between gap-4 px-6 py-6 text-[10.5px] uppercase tracking-[0.18em] text-slate-600 sm:px-10">
        <span dir="ltr">zouchan.com</span>
        <span className="hidden sm:inline">Mashhad · Iran</span>
      </footer>
    </div>
  );
}
