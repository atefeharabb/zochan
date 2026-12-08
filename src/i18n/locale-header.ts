import { defaultLocale, isLocale, localeMeta, type Locale } from "./config";

export const LOCALE_HEADER = "x-zouchan-locale";

export function resolveLocaleFromHeader(value: string | null | undefined): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export { localeMeta };
export type { Locale };
