import { cache } from "react";
import { prisma } from "@/lib/prisma";
import type { Locale } from "@/i18n/config";

export type Localized = Record<Locale, string>;

export type ContactSettings = {
  phoneDisplay: string;
  phoneDial: string;
  email: string;
  address: Localized;
  hours: Localized;
  mapsQuery: string;
  social: {
    linkedin: string;
    instagram: string;
    telegram: string;
    whatsapp: string;
  };
};

export type CompanySettings = {
  registrationNumber: string;
  nationalId: string;
  legalName: Localized;
  foundedNote: string;
};

export type StatsSettings = {
  /** Off by default: numbers are published only when the company confirms them. */
  enabled: boolean;
  items: { label: Localized; value: string; suffix: string }[];
};

export type FeatureSettings = {
  quote: boolean;
  news: boolean;
  gallery: boolean;
  exhibitions: boolean;
  faq: boolean;
  careers: boolean;
  cooperation: boolean;
};

export type SeoSettings = {
  googleSiteVerification: string;
  ogImage: string;
};

export type NotificationSettings = {
  salesEmail: string;
  sendCustomerConfirmation: boolean;
};

export type SiteSettings = {
  contact: ContactSettings;
  company: CompanySettings;
  stats: StatsSettings;
  features: FeatureSettings;
  seo: SeoSettings;
  notifications: NotificationSettings;
};

/**
 * Defaults reflect publicly reported company information only. Addresses and
 * phone numbers remain editable from the admin panel and must be confirmed by
 * the company before launch.
 */
export const defaultSettings: SiteSettings = {
  contact: {
    phoneDisplay: "051 6620320",
    phoneDial: "+98516620320",
    email: "info@zouchan.com",
    address: {
      fa: "مشهد، کیلومتر ۱۶ جاده مشهد ـ قوچان",
      en: "Km 16, Mashhad–Quchan Road, Mashhad, Iran",
      tr: "Meşhed–Kuçan yolu 16. km, Meşhed, İran",
    },
    hours: {
      fa: "شنبه تا چهارشنبه، ۸ تا ۱۶",
      en: "Saturday to Wednesday, 08:00–16:00",
      tr: "Cumartesi–Çarşamba, 08:00–16:00",
    },
    mapsQuery: "Zouchan Copper Industries, Mashhad-Quchan Road, Mashhad, Iran",
    social: { linkedin: "", instagram: "", telegram: "", whatsapp: "" },
  },
  company: {
    registrationNumber: "2060",
    nationalId: "10380165802",
    legalName: {
      fa: "شرکت صنایع مس ذوچن (سهامی خاص)",
      en: "Zouchan Copper Industries (Private Joint Stock)",
      tr: "Zouchan Bakır Sanayi A.Ş.",
    },
    foundedNote: "",
  },
  stats: { enabled: false, items: [] },
  features: {
    quote: true,
    news: true,
    gallery: true,
    exhibitions: true,
    faq: true,
    careers: true,
    cooperation: true,
  },
  seo: {
    googleSiteVerification: "",
    ogImage: "/media/products/tubes-blue-1600.webp",
  },
  notifications: { salesEmail: "info@zouchan.com", sendCustomerConfirmation: true },
};

function mergeDeep<T>(base: T, override: unknown): T {
  if (!override || typeof override !== "object" || Array.isArray(override)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override as Record<string, unknown>)) {
    if (value === null || value === undefined) continue;
    const current = out[key];
    if (
      current &&
      typeof current === "object" &&
      !Array.isArray(current) &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      out[key] = mergeDeep(current, value);
    } else {
      out[key] = value;
    }
  }
  return out as T;
}

export const SETTINGS_KEYS = ["contact", "company", "stats", "features", "seo", "notifications"] as const;
export type SettingsKey = (typeof SETTINGS_KEYS)[number];

/** Cached per request; tolerates a not-yet-migrated database. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const rows = await prisma.siteSetting.findMany();
    let settings = defaultSettings;
    for (const row of rows) {
      if (!(SETTINGS_KEYS as readonly string[]).includes(row.key)) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(row.value);
      } catch {
        continue;
      }
      settings = mergeDeep(settings, { [row.key]: parsed });
    }
    return settings;
  } catch {
    return defaultSettings;
  }
});

export function addressFor(settings: SiteSettings, locale: Locale): string {
  return settings.contact.address[locale] || settings.contact.address.en;
}

export function mapsLink(settings: SiteSettings): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.contact.mapsQuery)}`;
}

export const SOCIAL_LABELS: Record<keyof ContactSettings["social"], string> = {
  linkedin: "LinkedIn",
  instagram: "Instagram",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
};
