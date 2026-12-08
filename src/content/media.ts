import generated from "./media.generated.json";
import type { Locale } from "@/i18n/config";

type GeneratedImage = {
  category: string;
  slug: string;
  aspect: number;
  width: number;
  height: number;
  color: string;
  sources: { width: number; path: string; bytes: number }[];
};

/**
 * Prefix added to every media URL. Empty for normal server deployments; the
 * GitHub Pages build sets it to the repository path (e.g. "/zouchan").
 */
const ASSET_BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

const generatedImages = generated.images as Record<string, GeneratedImage>;

export type MediaKey = string;

export type MediaEntry = GeneratedImage & {
  key: string;
  alt: Record<Locale, string>;
  /** Short human caption used in the gallery lightbox. */
  caption: Record<Locale, string>;
};

type Copy = { alt: Record<Locale, string>; caption: Record<Locale, string> };

/**
 * Alt text is descriptive and factual: it states what the photograph actually
 * shows. Real plant photography is never presented as stock or vice versa.
 */
const COPY: Record<string, Copy> = {
  "production/molten-bath": {
    alt: {
      fa: "سطح مذاب مس در کوره با حرارت نارنجی روشن",
      en: "Molten copper alloy surface glowing orange inside a furnace",
      tr: "Fırın içinde turuncu parlayan ergimiş bakır alaşımı yüzeyi",
    },
    caption: {
      fa: "مذاب آلیاژ در کوره",
      en: "Molten alloy in the furnace",
      tr: "Fırındaki ergimiş alaşım",
    },
  },
  "production/ingot-mould-sparks": {
    alt: {
      fa: "ریختن مذاب در قالب و پاشش جرقه",
      en: "Molten metal poured into a mould with sparks flying",
      tr: "Kalıba dökülen ergimiş metal ve sıçrayan kıvılcımlar",
    },
    caption: {
      fa: "ریخته‌گری در قالب",
      en: "Casting into the mould",
      tr: "Kalıba döküm",
    },
  },
  "production/ladle-pour": {
    alt: {
      fa: "انتقال مذاب با پاتیل و جرقه‌های ناشی از ریختن",
      en: "Transferring molten alloy with a ladle, sparks rising from the pour",
      tr: "Pota ile ergimiş alaşım transferi ve dökümden yükselen kıvılcımlar",
    },
    caption: {
      fa: "انتقال مذاب",
      en: "Molten metal transfer",
      tr: "Ergimiş metal transferi",
    },
  },
  "production/crucible-pour": {
    alt: {
      fa: "اپراتور با لباس محافظ در حال ریختن مذاب از کوره بوته‌ای",
      en: "Operator in protective gear pouring molten alloy from a crucible furnace",
      tr: "Koruyucu ekipmanlı operatörün pota fırınından alaşım dökmesi",
    },
    caption: {
      fa: "ریختن مذاب از کوره بوته‌ای",
      en: "Pouring from the crucible furnace",
      tr: "Pota fırınından döküm",
    },
  },
  "production/twin-stream-pour": {
    alt: {
      fa: "دو جریان مذاب در حال ریختن به قالب‌های ریخته‌گری مداوم",
      en: "Two molten alloy streams pouring into continuous casting moulds",
      tr: "Sürekli döküm kalıplarına akan iki ergimiş alaşım akışı",
    },
    caption: {
      fa: "ریخته‌گری پیوسته مقاطع",
      en: "Continuous section casting",
      tr: "Sürekli kesit dökümü",
    },
  },
  "production/continuous-casting-operator": {
    alt: {
      fa: "اپراتور در کنار خط ریخته‌گری مداوم افقی در سالن تولید",
      en: "Operator beside a horizontal continuous casting line on the shop floor",
      tr: "Üretim sahasında yatay sürekli döküm hattının yanındaki operatör",
    },
    caption: {
      fa: "خط ریخته‌گری مداوم افقی",
      en: "Horizontal continuous casting line",
      tr: "Yatay sürekli döküm hattı",
    },
  },
  "production/melt-degassing": {
    alt: {
      fa: "کارگر در حال هم‌زدن مذاب با میله و خروج بخار از کوره",
      en: "Worker stirring the melt with a rod as steam rises from the furnace",
      tr: "Fırından buhar yükselirken ergiyi çubukla karıştıran çalışan",
    },
    caption: {
      fa: "آماده‌سازی مذاب",
      en: "Melt preparation",
      tr: "Eriyik hazırlığı",
    },
  },
  "production/cast-bar-rollers": {
    alt: {
      fa: "مقطع آلیاژی تازه‌ریخته‌شده روی غلتک‌های خط ریخته‌گری مداوم",
      en: "Freshly cast alloy bar running across the rollers of the continuous casting line",
      tr: "Sürekli döküm hattının silindirleri üzerinde yeni dökülmüş alaşım çubuğu",
    },
    caption: {
      fa: "مقطع نیمه‌ساخته روی خط",
      en: "Semi-finished section on the line",
      tr: "Hattaki yarı mamul kesit",
    },
  },
  "infrastructure/off-gas-ducting": {
    alt: {
      fa: "سیستم کانال‌کشی و غبارگیر صنعتی در محوطه کارخانه",
      en: "Industrial off-gas ducting and filtration system at the plant",
      tr: "Tesiste endüstriyel baca kanalı ve filtreleme sistemi",
    },
    caption: {
      fa: "تأسیسات جانبی کارخانه",
      en: "Plant infrastructure",
      tr: "Tesis altyapısı",
    },
  },
  "infrastructure/foundry-hall-wide": {
    alt: {
      fa: "نمای گسترده سالن تولید با تجهیزات ذوب و ریخته‌گری",
      en: "Wide view of the production hall with melting and casting equipment",
      tr: "Ergitme ve döküm ekipmanlarıyla üretim salonunun geniş görünümü",
    },
    caption: {
      fa: "سالن تولید",
      en: "Production hall",
      tr: "Üretim salonu",
    },
  },
  "infrastructure/foundry-hall": {
    alt: {
      fa: "نمای داخلی سالن تولید و تجهیزات صنعتی در حال کار",
      en: "Interior view of the production hall with industrial equipment in operation",
      tr: "Çalışan endüstriyel ekipmanlarla üretim salonunun iç görünümü",
    },
    caption: {
      fa: "تجهیزات سالن تولید",
      en: "Production hall equipment",
      tr: "Üretim salonu ekipmanları",
    },
  },
  "products/brass-billets": {
    alt: {
      fa: "شمش‌های برنجی با سطح براق در انبار محصول",
      en: "Brass billets with a bright golden surface stacked in the product area",
      tr: "Ürün alanında istiflenmiş parlak yüzeyli pirinç kütükler",
    },
    caption: {
      fa: "شمش برنجی",
      en: "Brass billets",
      tr: "Pirinç kütükler",
    },
  },
  "products/brass-round-bars": {
    alt: {
      fa: "مقاطع گرد برنجی با سطح ماشین‌کاری‌شده",
      en: "Round brass bars with a machined surface finish",
      tr: "İşlenmiş yüzeyli yuvarlak pirinç çubuklar",
    },
    caption: {
      fa: "مقاطع گرد برنجی",
      en: "Round brass bars",
      tr: "Yuvarlak pirinç çubuklar",
    },
  },
  "products/hollow-sections-bundle": {
    alt: {
      fa: "بسته‌بندی مقاطع توخالی آلیاژی مس در انبار",
      en: "Bundles of hollow copper alloy sections in storage",
      tr: "Depoda içi boş bakır alaşım kesit demetleri",
    },
    caption: {
      fa: "مقاطع توخالی",
      en: "Hollow sections",
      tr: "İçi boş kesitler",
    },
  },
  "products/section-racks": {
    alt: {
      fa: "مقاطع آلیاژی مس در قفسه‌های انبار محصول",
      en: "Copper alloy sections stored on racks in the finished goods area",
      tr: "Mamul alanında raflarda depolanan bakır alaşım kesitleri",
    },
    caption: {
      fa: "انبار مقاطع",
      en: "Section storage",
      tr: "Kesit deposu",
    },
  },
  "products/brass-rods-bundle": {
    alt: {
      fa: "دسته مقاطع برنجی طلایی‌رنگ در انبار",
      en: "A bundle of golden brass rods in the warehouse",
      tr: "Depoda altın renkli pirinç çubuk demeti",
    },
    caption: {
      fa: "مقاطع برنجی",
      en: "Brass rods",
      tr: "Pirinç çubuklar",
    },
  },
  "products/tube-stack": {
    alt: {
      fa: "مقاطع گرد توخالی چیده‌شده در انبار",
      en: "Stacked round hollow sections in storage",
      tr: "Depoda istiflenmiş yuvarlak içi boş kesitler",
    },
    caption: {
      fa: "مقاطع توخالی انبار",
      en: "Hollow sections in storage",
      tr: "Depodaki içi boş kesitler",
    },
  },
  "products/bar-racks-dark": {
    alt: {
      fa: "ردیف مقاطع آلیاژی در قفسه‌های انبار با نور کم",
      en: "Rows of alloy sections on storage racks under low light",
      tr: "Loş ışıkta depo raflarındaki alaşım kesit sıraları",
    },
    caption: {
      fa: "قفسه مقاطع",
      en: "Section racks",
      tr: "Kesit rafları",
    },
  },
  "products/tubes-blue": {
    alt: {
      fa: "مقاطع لوله‌ای مس با نور آبی صنعتی در پس‌زمینه تیره",
      en: "Copper tube sections lit with industrial blue light against a dark background",
      tr: "Koyu zemin üzerinde endüstriyel mavi ışıkla aydınlatılmış bakır boru kesitleri",
    },
    caption: {
      fa: "مقاطع لوله‌ای مس",
      en: "Copper tube sections",
      tr: "Bakır boru kesitleri",
    },
  },
  "products/tubes-blue-detail": {
    alt: {
      fa: "نمای نزدیک از مقاطع لوله‌ای با نور آبی",
      en: "Close-up of tube sections under blue light",
      tr: "Mavi ışık altında boru kesitlerinin yakın görünümü",
    },
    caption: {
      fa: "جزئیات مقاطع لوله‌ای",
      en: "Tube section detail",
      tr: "Boru kesit detayı",
    },
  },
  "products/tubes-red": {
    alt: {
      fa: "مقاطع مس با نور قرمز و بازتاب فلزی",
      en: "Copper sections lit with red light and metallic reflections",
      tr: "Kırmızı ışık ve metalik yansımalarla bakır kesitler",
    },
    caption: {
      fa: "مقاطع مس",
      en: "Copper sections",
      tr: "Bakır kesitler",
    },
  },
  "products/tubes-red-detail": {
    alt: {
      fa: "نمای نزدیک مقاطع گرد مس با نور قرمز",
      en: "Close-up of round copper sections under red light",
      tr: "Kırmızı ışık altında yuvarlak bakır kesitlerin yakın görünümü",
    },
    caption: {
      fa: "جزئیات مقاطع مس",
      en: "Copper section detail",
      tr: "Bakır kesit detayı",
    },
  },
  "products/components-still-life": {
    alt: {
      fa: "قطعات ماشین‌کاری‌شده شامل بوش، رینگ و دیسک آلیاژ مس",
      en: "Machined copper alloy components including bushes, rings and discs",
      tr: "Burç, halka ve disklerden oluşan işlenmiş bakır alaşım parçaları",
    },
    caption: {
      fa: "قطعات آلیاژی ماشین‌کاری‌شده",
      en: "Machined alloy components",
      tr: "İşlenmiş alaşım parçaları",
    },
  },
  "exhibition/metafo-2015-stand": {
    alt: {
      fa: "استاند شرکت صنایع مس ذوچن در نمایشگاه ایران متافو",
      en: "Zouchan Copper Industries stand at the Iran Metafo exhibition",
      tr: "Zouchan Bakır Sanayi standı, Iran Metafo fuarı",
    },
    caption: {
      fa: "استاند ذوچن در نمایشگاه",
      en: "Zouchan exhibition stand",
      tr: "Zouchan fuar standı",
    },
  },
  "exhibition/metafo-2015-team": {
    alt: {
      fa: "تیم فروش ذوچن در کنار استاند نمایشگاه",
      en: "Zouchan sales team beside the exhibition stand",
      tr: "Fuar standının yanında Zouchan satış ekibi",
    },
    caption: {
      fa: "تیم ذوچن در نمایشگاه",
      en: "Zouchan team at the exhibition",
      tr: "Fuarda Zouchan ekibi",
    },
  },
  "exhibition/metafo-2015-meeting": {
    alt: {
      fa: "جلسه تجاری در غرفه ذوچن در نمایشگاه صنایع فلزی",
      en: "Business meeting at the Zouchan booth during the metals exhibition",
      tr: "Metal fuarında Zouchan standında ticari görüşme",
    },
    caption: {
      fa: "مذاکره تجاری در غرفه",
      en: "Business meeting at the booth",
      tr: "Standda ticari görüşme",
    },
  },
  "exhibition/metafo-2025-team": {
    alt: {
      fa: "اعضای تیم ذوچن در نمایشگاه ایران متافو ۲۰۲۵",
      en: "Zouchan team members at Iran Metafo 2025",
      tr: "Iran Metafo 2025'te Zouchan ekip üyeleri",
    },
    caption: {
      fa: "حضور در ایران متافو ۲۰۲۵",
      en: "Iran Metafo 2025",
      tr: "Iran Metafo 2025",
    },
  },
  "exhibition/metafo-2025-directors": {
    alt: {
      fa: "مدیران شرکت در غرفه ذوچن در نمایشگاه",
      en: "Company directors at the Zouchan booth",
      tr: "Şirket yöneticileri Zouchan standında",
    },
    caption: {
      fa: "مدیران در غرفه شرکت",
      en: "Directors at the company booth",
      tr: "Şirket standında yöneticiler",
    },
  },
  "exhibition/metafo-2025-stand": {
    alt: {
      fa: "نمای غرفه ذوچن با مقاطع آلیاژی به نمایش درآمده",
      en: "View of the Zouchan booth with alloy sections on display",
      tr: "Sergilenen alaşım kesitleriyle Zouchan standı",
    },
    caption: {
      fa: "غرفه و محصولات نمایش داده‌شده",
      en: "Booth and displayed products",
      tr: "Stand ve sergilenen ürünler",
    },
  },
  "exhibition/stand-wide": {
    alt: {
      fa: "نمای باز غرفه ذوچن در نمایشگاه صنایع فلزی",
      en: "Wide view of the Zouchan booth at the metals exhibition",
      tr: "Metal fuarında Zouchan standının geniş görünümü",
    },
    caption: {
      fa: "غرفه ذوچن",
      en: "Zouchan booth",
      tr: "Zouchan standı",
    },
  },
  "exhibition/team-brandwall": {
    alt: {
      fa: "تیم ذوچن در مقابل دیوار برند شرکت",
      en: "Zouchan team in front of the company brand wall",
      tr: "Zouchan ekibi şirket marka duvarı önünde",
    },
    caption: {
      fa: "تیم و هویت برند",
      en: "Team and brand identity",
      tr: "Ekip ve marka kimliği",
    },
  },
  "exhibition/brand-rollup": {
    alt: {
      fa: "استند تبلیغاتی ذوچن با تصاویر مقاطع و کارخانه",
      en: "Zouchan roll-up banner showing sections and plant imagery",
      tr: "Kesitleri ve tesisi gösteren Zouchan roll-up afişi",
    },
    caption: {
      fa: "استند معرفی برند",
      en: "Brand roll-up",
      tr: "Marka roll-up",
    },
  },
  "exhibition/brand-pattern": {
    alt: {
      fa: "دیوار الگوی برند ذوچن با کدهای QR و لوگو",
      en: "Zouchan brand pattern wall with QR codes and logo tiles",
      tr: "QR kodları ve logo döşemeleriyle Zouchan marka desen duvarı",
    },
    caption: {
      fa: "الگوی بصری برند",
      en: "Brand pattern",
      tr: "Marka deseni",
    },
  },
  "quality/control-panel": {
    alt: {
      fa: "اپراتور در حال کنترل پنل برق و ابزار دقیق خط ریخته‌گری",
      en: "Operator monitoring the electrical and instrumentation panel of the casting line",
      tr: "Operatörün döküm hattının elektrik ve enstrümantasyon panosunu izlemesi",
    },
    caption: {
      fa: "کنترل پنل خط تولید",
      en: "Production line control panel",
      tr: "Üretim hattı kontrol paneli",
    },
  },
};

function fallbackCopy(key: string, category: string): Copy {
  const label = key.split("/")[1]?.replace(/-/g, " ") ?? category;
  return {
    alt: {
      fa: `تصویر کارخانه صنایع مس ذوچن — ${label}`,
      en: `Zouchan Copper Industries plant photograph — ${label}`,
      tr: `Zouchan Bakır Sanayi tesis fotoğrafı — ${label}`,
    },
    caption: { fa: label, en: label, tr: label },
  };
}

export const media: Record<string, MediaEntry> = Object.fromEntries(
  Object.entries(generatedImages).map(([key, image]) => {
    const copy = COPY[key] ?? fallbackCopy(key, image.category);
    const sources = image.sources.map((source) => ({ ...source, path: `${ASSET_BASE}${source.path}` }));
    return [key, { ...image, sources, key, ...copy }];
  })
);

export function getMedia(key: string): MediaEntry {
  const entry = media[key];
  if (entry) return entry;
  const first = Object.values(media)[0];
  return first;
}

export function tryGetMedia(key: string | null | undefined): MediaEntry | undefined {
  if (!key) return undefined;
  return media[key];
}

export const mediaByCategory = (category: string): MediaEntry[] =>
  Object.values(media).filter((entry) => entry.category === category);

/** Responsive `srcSet` for <picture>/<img>. */
export function srcSet(entry: MediaEntry): string {
  return entry.sources.map((source) => `${source.path} ${source.width}w`).join(", ");
}

export function largestSource(entry: MediaEntry): string {
  return entry.sources[entry.sources.length - 1]?.path ?? "";
}

export const MEDIA_CATEGORIES = [
  "production",
  "products",
  "infrastructure",
  "quality",
  "exhibition",
] as const;

export const imageCount = Object.keys(media).length;
export const imagesGeneratedAt = generated.generatedAt;
