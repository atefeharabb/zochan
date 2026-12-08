import Link from "next/link";
import {
  Anchor,
  ArrowUpRight,
  Car,
  Cog,
  Droplets,
  FlaskConical,
  Gauge,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { industries, type IndustryIcon } from "@/content/industries";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

const ICONS: Record<IndustryIcon, LucideIcon> = {
  droplets: Droplets,
  flask: FlaskConical,
  anchor: Anchor,
  car: Car,
  gauge: Gauge,
  cog: Cog,
  zap: Zap,
};

export function IndustryGrid({
  locale,
  ctaLabel,
  className,
  limit,
}: {
  locale: Locale;
  ctaLabel: string;
  className?: string;
  limit?: number;
}) {
  const items = limit ? industries.slice(0, limit) : industries;
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((industry, index) => {
        const Icon = ICONS[industry.icon];
        return (
          <li key={industry.slug}>
            <Link
              href={`/${locale}/industries/${industry.slug}`}
              className="group flex h-full flex-col justify-between rounded-card border border-slate-200 bg-white p-5 transition-all duration-300 ease-industrial hover:-translate-y-0.5 hover:border-navy/20 hover:shadow-lift sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-industrial-600 transition-colors group-hover:border-copper-200 group-hover:bg-copper-50 group-hover:text-copper-600">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] tracking-[0.18em] text-slate-300">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="mt-6">
                <h3 className="text-[15.5px] font-semibold text-navy">{industry.name[locale]}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{industry.lead[locale]}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-400 transition-colors group-hover:text-copper-600">
                {ctaLabel}
                <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
