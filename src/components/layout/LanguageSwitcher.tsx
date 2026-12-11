"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LANGUAGE_COOKIE, locales, localeMeta, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

type Props = {
  locale: Locale;
  label: string;
  variant?: "light" | "dark" | "inline";
  align?: "start" | "end";
  className?: string;
};

export function useSwitchLocale() {
  const router = useRouter();
  const pathname = usePathname();


  return async (next: Locale) => {
    // Turn the whole page left to right at once: the new language must not
    // wait for the next page load to change the reading direction.
    const meta = localeMeta[next];
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;

    try {
      await fetch("/api/language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: next }),
      });
      try {
        window.localStorage.setItem(LANGUAGE_COOKIE, next);
      } catch {
        /* storage may be blocked — the cookie still applies */
      }
    } catch {
      /* fall through: navigation still works, cookie retried next visit */
    }

    const segments = pathname.split("/").filter(Boolean);
    if (segments.length && locales.includes(segments[0] as Locale)) {
      segments[0] = next;
    } else {
      segments.unshift(next);
    }
    // Read the query string at click time: useSearchParams() would force every
    // page that renders the switcher into a client-side bailout.
    const query = typeof window === "undefined" ? "" : window.location.search;
    router.push(`/${segments.join("/")}${query}`);
    router.refresh();
  };
}

export function LanguageSwitcher({ locale, label, variant = "light", align = "end", className }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<Locale | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const switchLocale = useSwitchLocale();

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const triggerTone =
    variant === "light"
      ? "border-slate-300 bg-white text-navy hover:border-slate-400"
      : "border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15";

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold uppercase tracking-wider transition-colors",
          triggerTone
        )}
      >
        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{localeMeta[locale].short}</span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label={label}
          className={cn(
            "absolute z-[80] mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl",
            align === "end" ? "end-0" : "start-0"
          )}
        >
          {locales.map((option) => {
            const meta = localeMeta[option];
            const active = option === locale;
            return (
              <li key={option} role="option" aria-selected={active}>
                <button
                  type="button"
                  lang={meta.htmlLang}
                  dir={meta.dir}
                  disabled={pending !== null}
                  onClick={async () => {
                    setPending(option);
                    setOpen(false);
                    await switchLocale(option);
                    setPending(null);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors",
                    active ? "bg-slate-50 font-semibold text-navy" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <span className="flex flex-col">
                    <span className="leading-tight">{meta.nativeName}</span>
                    <span className="text-[11px] font-normal uppercase tracking-wider text-slate-400">
                      {meta.englishName}
                    </span>
                  </span>
                  {active ? <Check className="h-4 w-4 text-copper-500" aria-hidden="true" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function LanguageButtons({ locale, label }: { locale: Locale; label: string }) {
  const switchLocale = useSwitchLocale();
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {locales.map((option) => {
        const active = option === locale;
        return (
          <button
            key={option}
            type="button"
            onClick={() => switchLocale(option)}
            aria-pressed={active}
            className={cn(
              "rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors",
              active
                ? "border-navy bg-navy text-white"
                : "border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:text-navy"
            )}
          >
            {localeMeta[option].nativeName}
          </button>
        );
      })}
    </div>
  );
}
