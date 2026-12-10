"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { PictureFill } from "@/components/ui/Picture";

type Props = {
  eyebrow: string;
  title: string;
  subtitle: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  scrollHint: string;
  badges: string[];
  image: string;
  imageAlt: string;
};

export function Hero({
  eyebrow,
  title,
  subtitle,
  primary,
  secondary,
  scrollHint,
  badges,
  image,
  imageAlt,
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "12%"]);
  const fade = useTransform(scrollYProgress, [0, 0.85], [1, reduce ? 1 : 0.35]);

  return (
    <section
      ref={ref}
      className="relative flex min-h-[92svh] items-end overflow-hidden bg-navy text-white"
      aria-label={title}
    >
      <motion.div className="absolute inset-0" style={{ y }} aria-hidden="true">
        <motion.div
          className="absolute inset-0"
          initial={reduce ? undefined : { scale: 1.08 }}
          animate={reduce ? undefined : { scale: 1 }}
          transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <PictureFill image={image} alt={imageAlt} sizes="100vw" priority className="opacity-70" />
        </motion.div>
      </motion.div>

      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/70 to-navy/25" aria-hidden="true" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.85)_0%,rgba(2,6,23,0.35)_55%,rgba(2,6,23,0.55)_100%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 grid-overlay opacity-30" aria-hidden="true" />

      <motion.div style={{ opacity: fade }} className="shell relative pb-10 pt-40 sm:pb-14 lg:pb-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <motion.p
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="eyebrow eyebrow-light"
            >
              <span className="sr-only">—</span>
              {eyebrow}
            </motion.p>

            <motion.h1
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="display mt-6 max-w-none text-display-xl text-white"
            >
              {title}
            </motion.h1>

            <motion.p
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-none text-[15px] leading-[1.85] text-slate-300 sm:text-[17px]"
            >
              {subtitle}
            </motion.p>

            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.54 }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <ButtonLink href={primary.href} variant="copper" size="lg">
                {primary.label}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href={secondary.href} variant="light" size="lg">
                {secondary.label}
              </ButtonLink>
            </motion.div>
          </div>

          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7 }}
            className="lg:col-span-4"
          >
            <ul className="divide-y divide-white/12 border-y border-white/12">
              {badges.map((badge, index) => (
                <li key={badge} className="flex items-center justify-between gap-4 py-3">
                  <span className="text-[13px] text-slate-300">{badge}</span>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-copper-400/80">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        <div className="mt-10 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <span className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.22em] text-slate-400">
            <ArrowDown className="h-3.5 w-3.5 animate-pulse-line" aria-hidden="true" />
            {scrollHint}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-slate-500">Zouchan / Iran</span>
        </div>
      </motion.div>
    </section>
  );
}
