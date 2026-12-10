"use client";

import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Images } from "lucide-react";
import { cn } from "@/lib/utils";

export type StripImage = {
  key: string;
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  color?: string;
};

type Props = {
  images: StripImage[];
  href: string;
  ctaLabel: string;
  previousLabel: string;
  nextLabel: string;
  openLabel: string;
};

/**
 * Horizontal gallery strip with a depth effect. Touch and trackpad scroll it
 * natively (CSS scroll-snap); a mouse can drag it; the arrow buttons move one
 * card at a time. The 3D transform follows the scroll position, so it costs no
 * timers and stays smooth on phones.
 */
export function GalleryStrip3D({ images, href, ctaLabel, previousLabel, nextLabel, openLabel }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const dragRef = useRef<{ startX: number; startLeft: number; moved: boolean } | null>(null);

  const paint = useCallback(() => {
    frameRef.current = 0;
    const track = trackRef.current;
    if (!track) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = track.getBoundingClientRect();
    if (box.width === 0) return;
    const center = box.left + box.width / 2;

    for (const child of Array.from(track.children) as HTMLElement[]) {
      const card = child.getBoundingClientRect();
      const offset = (card.left + card.width / 2 - center) / (box.width / 2);
      const clamped = Math.max(-1.6, Math.min(1.6, offset));

      if (reduce) {
        child.style.transform = "";
        child.style.opacity = "";
        continue;
      }

      const rotate = clamped * -13;
      const scale = Math.max(0.8, 1 - Math.abs(clamped) * 0.16);
      const depth = -Math.abs(clamped) * 70;
      child.style.transform = `perspective(1500px) rotateY(${rotate.toFixed(2)}deg) translateZ(${depth.toFixed(
        1
      )}px) scale(${scale.toFixed(3)})`;
      child.style.opacity = Math.max(0.55, 1 - Math.abs(clamped) * 0.35).toFixed(3);
    }
  }, []);

  const schedule = useCallback(() => {
    if (frameRef.current) return;
    frameRef.current = window.requestAnimationFrame(paint);
  }, [paint]);

  useEffect(() => {
    schedule();
    const track = trackRef.current;
    if (!track) return;
    track.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      track.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, [schedule]);

  const step = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const first = track.firstElementChild as HTMLElement | null;
    const gap = 16;
    const amount = (first?.offsetWidth ?? 320) + gap;
    const rtl = document.documentElement.dir === "rtl";
    track.scrollBy({ left: direction * amount * (rtl ? -1 : 1), behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={trackRef}
        role="region"
        aria-label={ctaLabel}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") return;
          const track = trackRef.current;
          if (!track) return;
          dragRef.current = { startX: event.clientX, startLeft: track.scrollLeft, moved: false };
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          const track = trackRef.current;
          if (!drag || !track) return;
          const delta = event.clientX - drag.startX;
          if (Math.abs(delta) > 4) drag.moved = true;
          track.scrollLeft = drag.startLeft - delta;
        }}
        onPointerUp={() => {
          window.setTimeout(() => {
            dragRef.current = null;
          }, 0);
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
        onClickCapture={(event) => {
          if (dragRef.current?.moved) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-6 pt-2 outline-none focus-visible:ring-2 focus-visible:ring-copper-500/60 sm:px-8 lg:px-10"
        style={{ scrollbarGutter: "stable" }}
      >
        {images.map((image, index) => (
          <div
            key={image.key}
            className="w-[78vw] shrink-0 snap-center sm:w-[46vw] lg:w-[32vw] xl:w-[27vw]"
            style={{ transformStyle: "preserve-3d", willChange: "transform, opacity" }}
          >
            <Link
              href={href}
              aria-label={`${openLabel}: ${image.caption}`}
              className="group relative block overflow-hidden rounded-card border border-slate-200 bg-slate-100 shadow-[0_24px_60px_-40px_rgba(15,23,42,0.55)]"
              style={{ backgroundColor: image.color ?? undefined }}
            >
              <span className="block" style={{ aspectRatio: "4 / 3" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.src}
                  srcSet={image.srcSet}
                  sizes="(max-width: 640px) 78vw, (max-width: 1024px) 46vw, 30vw"
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  loading={index < 3 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="h-full w-full select-none object-cover transition-transform duration-700 ease-industrial group-hover:scale-[1.04]"
                />
              </span>
              <span
                className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/10 to-transparent"
                aria-hidden="true"
              />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-start">
                <span className="text-[12.5px] font-medium leading-snug text-white">
                  <span className="mb-1 block font-mono text-[10px] tracking-[0.2em] text-white/60">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {image.caption}
                </span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 text-white/80 transition-colors group-hover:border-copper-500 group-hover:bg-copper-500 group-hover:text-white">
                  <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
                </span>
              </span>
            </Link>
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-y-0 start-0 hidden w-16 bg-gradient-to-r from-slate-50 to-transparent lg:block" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-y-0 end-0 hidden w-16 bg-gradient-to-l from-slate-50 to-transparent lg:block" aria-hidden="true" />

      <div className="mt-2 flex items-center justify-between gap-3 px-5 sm:px-8 lg:px-10">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          <Images className="h-3.5 w-3.5" aria-hidden="true" />
          {images.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={previousLabel}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-navy transition-colors hover:border-navy"
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={nextLabel}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-navy transition-colors hover:border-navy"
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </button>
          <Link
            href={href}
            className={cn(
              "ms-1 inline-flex h-10 items-center gap-2 rounded-lg bg-navy px-4 text-[12.5px] font-semibold text-white",
              "transition-colors hover:bg-navy-800"
            )}
          >
            {ctaLabel}
            <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
