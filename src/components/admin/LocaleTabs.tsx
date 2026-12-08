"use client";

import { useState } from "react";
import { locales, localeMeta, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export type LocalePanel = { locale: Locale; status?: string; content: React.ReactNode };

const STATUS_STYLES: Record<string, string> = {
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  needs_review: "bg-amber-50 text-amber-700 ring-amber-200",
  missing: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function LocaleTabs({ panels }: { panels: LocalePanel[] }) {
  const [active, setActive] = useState<Locale>(panels[0]?.locale ?? locales[0]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
        {panels.map((panel) => {
          const meta = localeMeta[panel.locale];
          const isActive = active === panel.locale;
          return (
            <button
              key={panel.locale}
              type="button"
              onClick={() => setActive(panel.locale)}
              lang={meta.htmlLang}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors",
                isActive ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {meta.nativeName}
              {panel.status ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ring-1",
                    STATUS_STYLES[panel.status] ?? STATUS_STYLES.missing
                  )}
                >
                  {panel.status.replace("_", " ")}
                </span>
              ) : null}
            </button>
          );
        })}
        <span className="ms-auto text-[10.5px] uppercase tracking-[0.16em] text-slate-400">
          All languages are saved together
        </span>
      </div>

      {panels.map((panel) => (
        <div
          key={panel.locale}
          hidden={active !== panel.locale}
          lang={localeMeta[panel.locale].htmlLang}
          dir={localeMeta[panel.locale].dir}
        >
          {panel.content}
        </div>
      ))}
    </div>
  );
}
