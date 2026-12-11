"use client";

import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, Images } from "lucide-react";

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
  openLabel: string;
};

/**
 * Cover-flow gallery strip.
 *
 * One photo sits in the middle at full size. The two photos on its sides stay
 * visible, smaller, turned away and softly blurred. A finger swipes the strip
 * with native scroll-snap; a mouse can also drag it. The 3D look follows the
 * scroll position, so there are no timers and phones stay smooth.
 */
export function GalleryStrip3D({ images, href, ctaLabel, openLabel }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const snapTimer = useRef(0);
  const dragRef = useRef<{ startX: number; startLeft: number; moved: boolean } | null>(null);

  const paint = useCallback(() => {
    frameRef.current = 0;
    const track = trackRef.current;
    if (!track) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = track.getBoundingClientRect();
    if (box.width === 0) return;
    const center = box.left + box.width / 2;

    // A phone shows only a thin slice of each side photo, so the side photos
    // get a gentler turn and less blur there. Their soft outline stays visible.
    const narrow = box.width < 640;
    const rotateFactor = narrow ? 12 : 14;
    const depthFactor = narrow ? 50 : 70;
    const scaleMin = narrow ? 0.92 : 0.82;
    const scaleStep = narrow ? 0.04 : 0.1;
    const blurMax = narrow ? 1.8 : 3.2;
    const opacityMin = narrow ? 0.8 : 0.5;

    for (const child of Array.from(track.children) as HTMLElement[]) {
      const card = child.getBoundingClientRect();
      const distance = Math.abs(card.left + card.width / 2 - center) / (box.width / 2);
      const clamped = Math.min(1.8, distance);

      if (reduce) {
        child.style.transform = "";
        child.style.filter = "";
        child.style.opacity = "";
        continue;
      }

      const rotate = Math.sign(card.left + card.width / 2 - center) * clamped * -rotateFactor;
      const scale = Math.max(scaleMin, 1 - clamped * scaleStep);
      const depth = -clamped * depthFactor;
      child.style.transform = `perspective(1400px) rotateY(${rotate.toFixed(2)}deg) translateZ(${depth.toFixed(
        1
      )}px) scale(${scale.toFixed(3)})`;

      // The photos beside the middle one look out of focus and a little dim.
      if (clamped > 0.05) {
        child.style.filter = `blur(${Math.min(blurMax, clamped * (narrow ? 1.2 : 2.4)).toFixed(
          2
        )}px) brightness(${Math.max(narrow ? 0.9 : 0.62, 1 - clamped * 0.24).toFixed(2)})`;
      } else {
        child.style.filter = "";
      }
      child.style.opacity = Math.max(opacityMin, 1 - clamped * 0.32).toFixed(3);
    }
  }, []);

  const schedule = useCallback(() => {
    if (frameRef.current) return;
    frameRef.current = window.requestAnimationFrame(paint);
  }, [paint]);

  // CSS scroll-snap handles a finger swipe. A mouse drag and a fast fling can
  // stop between two photos, so the nearest photo is pulled to the middle.
  const snapToCenter = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const box = track.getBoundingClientRect();
    const center = box.left + box.width / 2;
    let best: HTMLElement | null = null;
    let bestDistance = Infinity;
    for (const child of Array.from(track.children) as HTMLElement[]) {
      const card = child.getBoundingClientRect();
      const distance = Math.abs(card.left + card.width / 2 - center);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = child;
      }
    }
    if (!best || bestDistance < 6) return;
    best.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, []);

  useEffect(() => {
    schedule();
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      schedule();
      window.clearTimeout(snapTimer.current);
      snapTimer.current = window.setTimeout(snapToCenter, 170);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    const onLoad = () => schedule();
    window.addEventListener("load", onLoad);
    return () => {
      track.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", onLoad);
      window.clearTimeout(snapTimer.current);
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, [schedule, snapToCenter]);

  return (
    <div className="relative">
      <div
        ref={trackRef}
        role="region"
        aria-label={ctaLabel}
        tabIndex={0}
        onKeyDown={(event) => {
          const track = trackRef.current;
          if (!track) return;
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
          const first = track.firstElementChild as HTMLElement | null;
          const amount = (first?.offsetWidth ?? 320) + 16;
          const rtl = document.documentElement.dir === "rtl";
          const direction = event.key === "ArrowRight" ? 1 : -1;
          track.scrollBy({ left: direction * amount * (rtl ? -1 : 1), behavior: "smooth" });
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
            const moved = dragRef.current?.moved;
            dragRef.current = null;
            if (moved) snapToCenter();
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
        className="hide-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto px-[calc((100%_-_58vw)/2)] pb-6 pt-3 outline-none focus-visible:ring-2 focus-visible:ring-copper-500/60 sm:gap-5 sm:px-[calc((100%_-_56vw)/2)] lg:px-[calc((100%_-_42vw)/2)]"
        style={{ scrollbarGutter: "stable", overscrollBehaviorX: "contain" }}
      >
        {images.map((image, index) => (
          <div
            key={image.key}
            className="w-[58vw] shrink-0 snap-center sm:w-[56vw] lg:w-[42vw]"
            style={{
              transformStyle: "preserve-3d",
              transformOrigin: "center center",
              willChange: "transform, filter, opacity",
            }}
          >
            <Link
              href={href}
              aria-label={`${openLabel}: ${image.caption}`}
              className="group relative block overflow-hidden rounded-card border border-slate-200 bg-slate-100 shadow-[0_30px_80px_-44px_rgba(15,23,42,0.6)]"
              style={{ backgroundColor: image.color ?? undefined }}
            >
              <span className="block" style={{ aspectRatio: "4 / 3" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.src}
                  srcSet={image.srcSet}
                  sizes="(max-width: 640px) 58vw, (max-width: 1024px) 56vw, 42vw"
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  loading={index < 4 ? "eager" : "lazy"}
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

      <div className="pointer-events-none absolute inset-y-0 start-0 hidden w-20 bg-gradient-to-r from-slate-50 to-transparent lg:block" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-y-0 end-0 hidden w-20 bg-gradient-to-l from-slate-50 to-transparent lg:block" aria-hidden="true" />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 lg:px-10">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          <Images className="h-3.5 w-3.5" aria-hidden="true" />
          {images.length}
        </span>
        <Link
          href={href}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-navy px-5 text-[12.5px] font-semibold text-white transition-colors hover:bg-navy-800"
        >
          {ctaLabel}
          <ArrowUpRight className="h-3.5 w-3.5 flip-x" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
