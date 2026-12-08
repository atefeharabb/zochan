export const locales = ["fa", "en", "tr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fa";

export const LANGUAGE_COOKIE = "zouchan_lang";
export const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

type LocaleMeta = {
  code: Locale;
  /** Name written in its own language, as required by the entry screen. */
  nativeName: string;
  englishName: string;
  /** Latin transliteration used in language menus. */
  short: string;
  dir: "rtl" | "ltr";
  htmlLang: string;
  ogLocale: string;
  fontClass: string;
  /** Used by Intl formatting for dates/numbers. */
  intl: string;
  country: string;
  flagLabel: string;
};

export const localeMeta: Record<Locale, LocaleMeta> = {
  fa: {
    code: "fa",
    nativeName: "فارسی",
    englishName: "Persian",
    short: "FA",
    dir: "rtl",
    htmlLang: "fa-IR",
    ogLocale: "fa_IR",
    fontClass: "font-fa",
    intl: "fa-IR",
    country: "Iran",
    flagLabel: "IR",
  },
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    short: "EN",
    dir: "ltr",
    htmlLang: "en",
    ogLocale: "en_US",
    fontClass: "font-en",
    intl: "en-GB",
    country: "International",
    flagLabel: "EN",
  },
  tr: {
    code: "tr",
    nativeName: "Türkçe",
    englishName: "Turkish",
    short: "TR",
    dir: "ltr",
    htmlLang: "tr",
    ogLocale: "tr_TR",
    fontClass: "font-tr",
    intl: "tr-TR",
    country: "Türkiye",
    flagLabel: "TR",
  },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

export function localePath(locale: Locale, path = "/"): string {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${clean}`;
}

export function otherLocales(locale: Locale): Locale[] {
  return locales.filter((l) => l !== locale);
}

/** Direction helper for inline styles and data attributes. */
export function dirOf(locale: Locale): "rtl" | "ltr" {
  return localeMeta[locale].dir;
}

export function formatDate(value: Date | string, locale: Locale): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(localeMeta[locale].intl, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(localeMeta[locale].intl).format(value);
}
