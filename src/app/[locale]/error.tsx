"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] route error", error.message, error.digest);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-6 py-20">
      <div className="w-full max-w-lg rounded-panel border border-slate-200 bg-white p-8 text-center shadow-panel">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold text-navy">Server error</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
          Something went wrong while rendering this page. Please try again.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-[11px] text-slate-400">ref: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-navy"
          >
            Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
