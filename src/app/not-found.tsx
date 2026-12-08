import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getDictionarySync } from "@/i18n";
import { locales, localeMeta } from "@/i18n/config";
import { resolveLocaleFromHeader, LOCALE_HEADER } from "@/i18n/locale-header";
import { Logo } from "@/components/brand/Logo";

export default async function NotFound() {
  const headerList = process.env.ZOUCHAN_STATIC_EXPORT === "1" ? null : await headers();
  const locale = resolveLocaleFromHeader(headerList?.get(LOCALE_HEADER));
  const dict = getDictionarySync(locale);
  const meta = localeMeta[locale];

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-navy px-6 py-16 text-white"
      dir={meta.dir}
      lang={meta.htmlLang}
    >
      <div className="pointer-events-none absolute inset-0 hex-pattern opacity-10" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -end-32 -top-32 h-[420px] w-[420px] rounded-full bg-copper-500/15 blur-[120px]"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-xl text-center">
        <div className="flex justify-center">
          <Logo href={`/${locale}`} variant="light" label={dict.meta.siteName} />
        </div>
        <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.3em] text-copper-400">Error 404</p>
        <h1 className="display mt-4 text-3xl text-white sm:text-4xl">{dict.errors.notFoundTitle}</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-slate-400">{dict.errors.notFoundBody}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-2 rounded-lg bg-copper-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-copper-600"
          >
            {dict.errors.backHome}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
          <Link
            href={`/${locale}/contact`}
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            {dict.actions.contactUs}
          </Link>
        </div>

        <ul className="mt-10 flex flex-wrap items-center justify-center gap-4 text-[12px] text-slate-500">
          {locales.map((option) => (
            <li key={option}>
              <Link href={`/${option}`} lang={localeMeta[option].htmlLang} className="hover:text-white">
                {localeMeta[option].nativeName}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
