"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type GalleryImage = {
  id: string;
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
  category: string;
  color?: string;
};

type Props = {
  images: GalleryImage[];
  filters: { key: string; label: string }[];
  labels: {
    all: string;
    close: string;
    next: string;
    previous: string;
    open: string;
    empty: string;
    counter: string;
  };
  columns?: 2 | 3;
};

export function GalleryGrid({ images, filters, labels, columns = 3 }: Props) {
  const [active, setActive] = useState("all");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const filtered = useMemo(
    () => (active === "all" ? images : images.filter((image) => image.category === active)),
    [active, images]
  );

  const close = useCallback(() => setOpenIndex(null), []);
  const next = useCallback(() => {
    setOpenIndex((index) => (index === null ? null : (index + 1) % filtered.length));
  }, [filtered.length]);
  const previous = useCallback(() => {
    setOpenIndex((index) => (index === null ? null : (index - 1 + filtered.length) % filtered.length));
  }, [filtered.length]);

  useEffect(() => {
    if (openIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") previous();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [openIndex, close, next, previous]);

  const current = openIndex === null ? null : filtered[openIndex];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((filter) => {
          const isActive = filter.key === active;
          return (
            <button
              key={filter.key}
              type="button"
              onClick={() => {
                setActive(filter.key);
                setOpenIndex(null);
              }}
              aria-pressed={isActive}
              className={cn(
                "rounded-full border px-4 py-2 text-[13px] font-medium transition-colors",
                isActive
                  ? "border-navy bg-navy text-white"
                  : "border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:text-navy"
              )}
            >
              {filter.label}
            </button>
          );
        })}
        <span className="ms-auto text-[12px] tabular-nums text-slate-400">
          {filtered.length} {labels.counter}
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-10 rounded-card border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
          {labels.empty}
        </p>
      ) : (
        <ul
          className={cn(
            "mt-8 grid gap-3 sm:gap-4",
            columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"
          )}
        >
          {filtered.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={`${labels.open}: ${image.alt}`}
                className="group relative block w-full overflow-hidden rounded-card border border-slate-200 bg-slate-100"
                style={{ backgroundColor: image.color ?? undefined }}
              >
                <span className="block" style={{ aspectRatio: `${image.width} / ${image.height}` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.src}
                    srcSet={image.srcSet}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-industrial group-hover:scale-[1.04]"
                  />
                </span>
                <span className="absolute inset-0 bg-gradient-to-t from-navy/70 via-navy/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
                <span className="absolute inset-x-0 bottom-0 flex translate-y-2 items-end justify-between gap-3 p-4 text-start opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                  <span className="text-[12.5px] font-medium text-white">{image.caption ?? image.alt}</span>
                  <Expand className="h-4 w-4 shrink-0 text-white/80" aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence>
        {current ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] flex flex-col bg-navy/95 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={current.alt}
          >
            <div className="flex items-center justify-between px-4 py-4 sm:px-6">
              <span className="font-mono text-[11px] tracking-[0.2em] text-white/60">
                {String((openIndex ?? 0) + 1).padStart(2, "0")} / {String(filtered.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white transition-colors hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center px-3 pb-4 sm:px-6">
              <button
                type="button"
                onClick={previous}
                aria-label={labels.previous}
                className="absolute start-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-navy/60 text-white transition-colors hover:bg-white/10 sm:start-6"
              >
                <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
              </button>

              <motion.figure
                key={current.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="flex max-h-full flex-col items-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current.src}
                  alt={current.alt}
                  className="max-h-[74vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
                  width={current.width}
                  height={current.height}
                />
                <figcaption className="mt-4 max-w-2xl text-center text-[13px] text-slate-300">
                  {current.caption ?? current.alt}
                </figcaption>
              </motion.figure>

              <button
                type="button"
                onClick={next}
                aria-label={labels.next}
                className="absolute end-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-navy/60 text-white transition-colors hover:bg-white/10 sm:end-6"
              >
                <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
