import type { Locale } from "@/i18n/config";

export type ProductGroup = {
  slug: string;
  name: Record<Locale, string>;
  short: Record<Locale, string>;
  image: string;
  featured: boolean;
  sortOrder: number;
};

/**
 * The five product families publicly attributed to Zouchan. No dimensions,
 * capacities or composition values are asserted here — those belong to the
 * admin-managed product records once confirmed by the company.
 */
export const productGroups: ProductGroup[] = [
  {
    slug: "brass-alloys",
    name: {
      fa: "آلیاژهای برنج",
      en: "Brass Alloys",
      tr: "Pirinç Alaşımları",
    },
    short: {
      fa: "آلیاژهای مس و روی با قابلیت ماشین‌کاری مناسب برای قطعات صنعتی و اتصالات.",
      en: "Copper-zinc alloys with good machinability for industrial components and fittings.",
      tr: "Endüstriyel parçalar ve bağlantılar için iyi işlenebilirlik sunan bakır-çinko alaşımları.",
    },
    image: "products/brass-round-bars",
    featured: true,
    sortOrder: 1,
  },
  {
    slug: "bronze-alloys",
    name: {
      fa: "آلیاژهای برنز",
      en: "Bronze Alloys",
      tr: "Bronz Alaşımları",
    },
    short: {
      fa: "آلیاژهای مس با قلع و عناصر آلیاژی دیگر برای کاربردهای سایشی و مقاوم به خوردگی.",
      en: "Copper alloys with tin and other alloying elements for wear and corrosion-resistant applications.",
      tr: "Aşınma ve korozyon direnci gerektiren uygulamalar için kalay ve diğer elementlerle bakır alaşımları.",
    },
    image: "products/brass-billets",
    featured: true,
    sortOrder: 2,
  },
  {
    slug: "aluminium-bronze",
    name: {
      fa: "آلومینیوم برنز",
      en: "Aluminium Bronze",
      tr: "Alüminyum Bronz",
    },
    short: {
      fa: "گروه آلیاژی مس-آلومینیوم با مقاومت بالای مکانیکی و خوردگی برای تجهیزات سنگین.",
      en: "Copper-aluminium alloys with high mechanical strength and corrosion resistance for demanding equipment.",
      tr: "Zorlu ekipmanlar için yüksek mekanik dayanım ve korozyon direncine sahip bakır-alüminyum alaşımları.",
    },
    image: "products/components-still-life",
    featured: true,
    sortOrder: 3,
  },
  {
    slug: "copper-alloy-profiles",
    name: {
      fa: "مقاطع آلیاژی مس",
      en: "Copper Alloy Profiles",
      tr: "Bakır Alaşım Profilleri",
    },
    short: {
      fa: "مقاطع نیمه‌ساخته آلیاژی مس در اشکال گرد، چندضلعی و توخالی برای ماشین‌کاری.",
      en: "Semi-finished copper alloy sections in round, polygonal and hollow shapes for machining.",
      tr: "İşleme için yuvarlak, çokgen ve içi boş şekillerde yarı mamul bakır alaşım kesitleri.",
    },
    image: "products/hollow-sections-bundle",
    featured: true,
    sortOrder: 4,
  },
  {
    slug: "brass-wire",
    name: {
      fa: "سیم برنجی",
      en: "Brass Wire",
      tr: "Pirinç Tel",
    },
    short: {
      fa: "سیم برنجی برای کاربردهای الکتریکی، اتصالات و قطعات دقیق.",
      en: "Brass wire for electrical applications, connectors and precision components.",
      tr: "Elektrik uygulamaları, bağlantılar ve hassas parçalar için pirinç tel.",
    },
    image: "products/tubes-red-detail",
    featured: true,
    sortOrder: 5,
  },
];

export function groupName(slug: string, locale: Locale): string {
  const group = productGroups.find((item) => item.slug === slug);
  return group?.name[locale] ?? slug;
}
