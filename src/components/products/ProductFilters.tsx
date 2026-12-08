"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export type FilterCategory = { slug: string; name: string; count: number };

export function ProductFilters({
  locale,
  categories,
  labels,
  total,
}: {
  locale: Locale;
  categories: FilterCategory[];
  labels: {
    search: string;
    filterCategory: string;
    all: string;
    clear: string;
    resultCount: string;
  };
  total: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const activeCategory = params.get("category") ?? "";
  const [query, setQuery] = useState(params.get("q") ?? "");

  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [params]);

  function navigate(nextQuery: string, nextCategory: string) {
    const search = new URLSearchParams();
    if (nextQuery.trim()) search.set("q", nextQuery.trim());
    if (nextCategory) search.set("category", nextCategory);
    const qs = search.toString();
    startTransition(() => {
      router.push(`/${locale}/products${qs ? `?${qs}` : ""}`, { scroll: false });
    });
  }

  return (
    <div className="rounded-panel border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <form
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            navigate(query, activeCategory);
          }}
          role="search"
        >
          <label htmlFor="product-search" className="sr-only">
            {labels.search}
          </label>
          <Search
            className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="product-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.search}
            className="field h-11 ps-10 pe-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                navigate("", activeCategory);
              }}
              aria-label={labels.clear}
              className="absolute inset-y-0 end-2 my-auto inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-navy"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </form>

        <div className="flex items-center gap-3">
          <span className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 sm:block">
            {labels.filterCategory}
          </span>
          <div className="hide-scrollbar flex max-w-full gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => navigate(query, "")}
              aria-pressed={!activeCategory}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                !activeCategory
                  ? "border-navy bg-navy text-white"
                  : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
              )}
            >
              {labels.all}
            </button>
            {categories.map((category) => (
              <button
                key={category.slug}
                type="button"
                onClick={() => navigate(query, category.slug)}
                aria-pressed={activeCategory === category.slug}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                  activeCategory === category.slug
                    ? "border-navy bg-navy text-white"
                    : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
                )}
              >
                {category.name}
                <span className="ms-1.5 text-[10px] opacity-60">{category.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11.5px] text-slate-400" aria-live="polite">
        {pending ? dictLoading(locale) : `${total} ${labels.resultCount}`}
      </p>
    </div>
  );
}

function dictLoading(locale: Locale): string {
  return locale === "fa" ? "در حال بارگذاری…" : locale === "tr" ? "Yükleniyor…" : "Loading…";
}
