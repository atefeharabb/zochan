"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { Locale } from "@/i18n/config";

type Stat = { label: string; value: string; suffix: string };

export function StatsBand({ stats, locale }: { stats: Stat[]; locale: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="grid gap-px overflow-hidden rounded-panel bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-navy px-6 py-7">
          <p className="font-display text-3xl font-semibold tabular-nums text-white sm:text-4xl">
            <CountUp value={stat.value} run={visible && !reduce} locale={locale} />
            {stat.suffix ? <span className="ms-1 text-copper-400">{stat.suffix}</span> : null}
          </p>
          <p className="mt-2 text-[12.5px] uppercase tracking-[0.16em] text-slate-400">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}

function CountUp({ value, run, locale }: { value: string; run: boolean; locale: Locale }) {
  const numeric = Number(value.replace(/[^\d.]/g, ""));
  const prefix = value.match(/^[^\d]*/)?.[0] ?? "";
  const suffix = value.match(/[^\d.]*$/)?.[0] ?? "";
  const [display, setDisplay] = useState(run ? 0 : numeric);

  useEffect(() => {
    if (!run || !Number.isFinite(numeric)) return;
    let frame = 0;
    const duration = 1200;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(numeric * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, numeric]);

  if (!Number.isFinite(numeric)) return <>{value}</>;

  const formatted = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : locale === "tr" ? "tr-TR" : "en-GB", {
    maximumFractionDigits: numeric % 1 === 0 ? 0 : 1,
  }).format(display);

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
}
