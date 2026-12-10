"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { ProductCard, type ProductCardData } from "@/components/products/ProductCard";
import { cn } from "@/lib/utils";

export type CatalogueItem = ProductCardData & { categorySlug?: string; search: string };

type Props = {
  items: CatalogueItem[];
  basePath: string;
  totalLabel: string;
  labels: {
    search: string;
    filterCategory: string;
    all: string;
    clear: string;
    resultCount: string;
    empty: string;
    emptyHint: string;
    viewDetails: string;
  };
};

/**
 * Search and category buttons run in the browser, so they also work on the
 * static build (GitHub Pages and the cPanel bundle) where nothing re-renders
 * on the server.
 */
export function ProductCatalogue({ items, basePath, totalLabel, labels }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") ?? "");
    setCategory(params.get("category") ?? "");
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("category", category);
    const qs = params.toString();
    window.history.replaceState(null, "", `${basePath}${qs ? `?${qs}` : ""}`);
  }, [query, category, basePath]);

  const categories = useMemo(() => {
    const seen = new Map<string, { slug: string; name: string; count: number }>();
    for (const item of items) {
      if (!item.categorySlug) continue;
      const entry = seen.get(item.categorySlug) ?? {
        slug: item.categorySlug,
        name: item.category ?? item.categorySlug,
        count: 0,
      };
      entry.count += 1;
      seen.set(item.categorySlug, entry);
    }
    return Array.from(seen.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesQuery = !needle || item.search.includes(needle) || item.name.toLowerCase().includes(needle);
      const matchesCategory = !category || item.categorySlug === category;
      return matchesQuery && matchesCategory;
    });
  }, [items, query, category]);

  return (
    <div>
      <div className="rounded-panel border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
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
                onClick={() => setQuery("")}
                aria-label={labels.clear}
                className="absolute inset-y-0 end-2 my-auto inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-navy"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 sm:block">
              {labels.filterCategory}
            </span>
            <div className="hide-scrollbar flex max-w-full gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategory("")}
                aria-pressed={!category}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                  !category
                    ? "border-navy bg-navy text-white"
                    : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
                )}
              >
                {labels.all}
                <span className="ms-1.5 text-[10px] opacity-60">{items.length}</span>
              </button>
              {categories.map((entry) => (
                <button
                  key={entry.slug}
                  type="button"
                  onClick={() => setCategory(entry.slug)}
                  aria-pressed={category === entry.slug}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                    category === entry.slug
                      ? "border-navy bg-navy text-white"
                      : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
                  )}
                >
                  {entry.name}
                  <span className="ms-1.5 text-[10px] opacity-60">{entry.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11.5px] text-slate-400" aria-live="polite">
          {filtered.length} {labels.resultCount} · {totalLabel}
        </p>
      </div>

      {filtered.length ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, index) => (
            <ProductCard
              key={item.slug}
              product={{ ...item, index: index + 1 }}
              href={`${basePath}/${item.slug}`}
              ctaLabel={labels.viewDetails}
              className="h-full"
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-panel border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <p className="text-[15px] font-semibold text-navy">{labels.empty}</p>
          <p className="mt-2 text-[13px] text-slate-500">{labels.emptyHint}</p>
        </div>
      )}
    </div>
  );
}
