import { cache } from "react";
import { defaultLocale, isLocale, localePath, type Locale } from "./config";
import { fa, type Dictionary } from "./dictionaries/fa";
import { en } from "./dictionaries/en";
import { tr } from "./dictionaries/tr";

const dictionaries: Record<Locale, Dictionary> = { fa, en, tr };

export const getDictionary = cache(async (locale: string): Promise<Dictionary> => {
  const key: Locale = isLocale(locale) ? locale : defaultLocale;
  return dictionaries[key];
});

export function getDictionarySync(locale: string): Dictionary {
  const key: Locale = isLocale(locale) ? locale : defaultLocale;
  return dictionaries[key];
}

/** Resolves a `[locale]` param, falling back to the default locale. */
export function resolveLocale(value: string | undefined): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export function localizedHref(locale: Locale, path = "/"): string {
  return localePath(locale, path);
}

export type { Dictionary };
export { fa, en, tr };
