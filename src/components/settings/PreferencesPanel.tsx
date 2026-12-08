"use client";

import { useEffect, useState } from "react";
import { Contrast, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { LanguageButtons } from "@/components/layout/LanguageSwitcher";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fa";

const MOTION_KEY = "zouchan_reduce_motion";
const CONTRAST_KEY = "zouchan_high_contrast";

export function PreferencesPanel({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const motion = window.localStorage.getItem(MOTION_KEY) === "true";
      const contrast = window.localStorage.getItem(CONTRAST_KEY) === "true";
      setReduceMotion(motion);
      setHighContrast(contrast);
      document.documentElement.dataset.reduceMotion = motion ? "true" : "false";
      document.documentElement.dataset.contrast = contrast ? "high" : "normal";
    } catch {
      /* preferences are optional */
    }
  }, []);

  function persist(key: string, value: boolean) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      /* ignore */
    }
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }

  return (
    <div className="space-y-4">
      <section className="rounded-panel border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-navy">{dict.settings.languageTitle}</h2>
        <p className="mt-1.5 text-[13px] text-slate-500">{dict.settings.languageLead}</p>
        <div className="mt-4">
          <LanguageButtons locale={locale} label={dict.settings.languageTitle} />
        </div>
      </section>

      <section className="rounded-panel border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-navy">{dict.settings.appearanceTitle}</h2>
        <div className="mt-4 space-y-3">
          <Toggle
            icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
            title={dict.settings.reduceMotion}
            body={dict.settings.reduceMotionBody}
            checked={reduceMotion}
            onChange={(value) => {
              setReduceMotion(value);
              document.documentElement.dataset.reduceMotion = value ? "true" : "false";
              persist(MOTION_KEY, value);
            }}
          />
          <Toggle
            icon={<Contrast className="h-4 w-4" aria-hidden="true" />}
            title={dict.settings.highContrast}
            body={dict.settings.highContrastBody}
            checked={highContrast}
            onChange={(value) => {
              setHighContrast(value);
              document.documentElement.dataset.contrast = value ? "high" : "normal";
              persist(CONTRAST_KEY, value);
            }}
          />
        </div>
        {saved ? <p className="mt-3 text-[12px] font-medium text-emerald-600">{dict.settings.saved}</p> : null}
      </section>

      <section className="rounded-panel border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-navy">{dict.settings.privacyTitle}</h2>
        <h3 className="mt-4 text-[13px] font-semibold text-slate-700">{dict.settings.cookiesTitle}</h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">{dict.settings.cookiesBody}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              try {
                window.localStorage.removeItem(MOTION_KEY);
                window.localStorage.removeItem(CONTRAST_KEY);
              } catch {
                /* ignore */
              }
              setReduceMotion(false);
              setHighContrast(false);
              document.documentElement.dataset.reduceMotion = "false";
              document.documentElement.dataset.contrast = "normal";
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-[12.5px] font-medium text-slate-600 hover:border-navy hover:text-navy"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {dict.settings.clearPreferences}
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-[12.5px] font-medium text-slate-600 hover:border-navy hover:text-navy"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {dict.common.back}
          </button>
        </div>
      </section>
    </div>
  );
}

function Toggle({
  icon,
  title,
  body,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300">
      <span className="flex gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
          {icon}
        </span>
        <span>
          <span className="block text-[13.5px] font-semibold text-navy">{title}</span>
          <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">{body}</span>
        </span>
      </span>
      <span
        className={`relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-industrial-600" : "bg-slate-300"
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px] rtl:-translate-x-[22px]" : "translate-x-[3px] rtl:-translate-x-[3px]"
          }`}
        />
      </span>
    </label>
  );
}
