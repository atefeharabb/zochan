"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, MessageSquareText } from "lucide-react";
import type { Locale } from "@/i18n/config";

export function FloatingActions({
  locale,
  backToTopLabel,
  contactLabel,
}: {
  locale: Locale;
  backToTopLabel: string;
  contactLabel: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 640);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-5 end-4 z-40 flex flex-col items-end gap-2.5 sm:bottom-6 sm:end-6">
      <Link
        href={`/${locale}/contact`}
        aria-label={contactLabel}
        className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-industrial-600 text-white shadow-lg shadow-industrial-600/30 transition-transform hover:-translate-y-0.5 hover:bg-industrial-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-industrial-400 focus-visible:ring-offset-2 sm:h-12 sm:w-12"
      >
        <MessageSquareText className="h-5 w-5" aria-hidden="true" />
      </Link>
      <AnimatePresence>
        {visible ? (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label={backToTopLabel}
            className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-navy shadow-md transition-colors hover:border-navy hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
