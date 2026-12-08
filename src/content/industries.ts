import type { Locale } from "@/i18n/config";
import type { MediaKey } from "./media";

export type IndustryIcon = "droplets" | "flask" | "anchor" | "car" | "gauge" | "cog" | "zap";

export type Industry = {
  slug: string;
  icon: IndustryIcon;
  image: MediaKey;
  name: Record<Locale, string>;
  lead: Record<Locale, string>;
  body: Record<Locale, string>;
  applications: Record<Locale, string[]>;
  alloys: Record<Locale, string[]>;
};

/**
 * Application areas for copper alloys. Written as potential applications of the
 * material family — not as a record of delivered projects or customers.
 */
export const industries: Industry[] = [
  {
    slug: "oil-and-gas",
    icon: "droplets",
    image: "infrastructure/off-gas-ducting",
    name: {
      fa: "نفت و گاز",
      en: "Oil & Gas",
      tr: "Petrol ve Gaz",
    },
    lead: {
      fa: "قطعات مقاوم به خوردگی برای تجهیزات فرآیندی و انتقال سیال در محیط‌های خورنده.",
      en: "Corrosion-resistant components for process equipment and fluid handling in aggressive environments.",
      tr: "Agresif ortamlarda proses ekipmanları ve akışkan transferi için korozyona dirençli parçalar.",
    },
    body: {
      fa: "آلیاژهای مس، به‌ویژه آلومینیوم برنز و برنز قلع‌دار، در ساخت قطعات شیرآلات، پمپ و اتصالات صنعتی کاربرد دارند. انتخاب گرید نهایی به سیال، دما، فشار و شرایط سایش وابسته است و باید توسط واحد فنی تأیید شود.",
      en: "Copper alloys — particularly aluminium bronze and tin bronze — are used for valve, pump and industrial fitting components. Final grade selection depends on the fluid, temperature, pressure and wear conditions, and must be confirmed by the technical team.",
      tr: "Bakır alaşımları, özellikle alüminyum bronz ve kalay bronz, vana, pompa ve endüstriyel bağlantı parçalarında kullanılır. Nihai kalite seçimi akışkana, sıcaklığa, basınca ve aşınma koşullarına bağlıdır ve teknik birim tarafından onaylanmalıdır.",
    },
    applications: {
      fa: ["بدنه و نشیمنگاه شیر", "قطعات پمپ", "اتصالات صنعتی", "بوش و یاتاقان"],
      en: ["Valve bodies and seats", "Pump components", "Industrial fittings", "Bushes and bearings"],
      tr: ["Vana gövdesi ve yuvası", "Pompa parçaları", "Endüstriyel bağlantılar", "Burç ve yataklar"],
    },
    alloys: {
      fa: ["آلومینیوم برنز", "برنز قلع‌دار", "برنج"],
      en: ["Aluminium bronze", "Tin bronze", "Brass"],
      tr: ["Alüminyum bronz", "Kalay bronz", "Pirinç"],
    },
  },
  {
    slug: "petrochemical",
    icon: "flask",
    image: "infrastructure/foundry-hall",
    name: {
      fa: "پتروشیمی",
      en: "Petrochemical",
      tr: "Petrokimya",
    },
    lead: {
      fa: "کاربرد در تجهیزات جانبی، اتصالات و قطعات سایشی واحدهای فرآیندی.",
      en: "Use in auxiliary equipment, fittings and wear parts in process units.",
      tr: "Proses ünitelerinde yardımcı ekipman, bağlantı ve aşınma parçalarında kullanım.",
    },
    body: {
      fa: "در محیط‌های پتروشیمی، مقاومت به خوردگی و پایداری خواص در دماهای متوسط اهمیت دارد. آلیاژهای مس در مبدل‌های حرارتی، اتصالات و قطعات پمپ به‌کار می‌روند؛ هرچند سازگاری با سیال فرآیندی باید مورد ارزیابی فنی قرار گیرد.",
      en: "In petrochemical environments, corrosion resistance and property stability at moderate temperatures matter. Copper alloys appear in heat exchanger components, fittings and pump parts, although compatibility with the process fluid must be technically assessed.",
      tr: "Petrokimya ortamlarında korozyon direnci ve orta sıcaklıklarda özellik kararlılığı önemlidir. Bakır alaşımları ısı değiştirici parçalarında, bağlantılarda ve pompa parçalarında kullanılır; ancak proses akışkanıyla uyumluluk teknik olarak değerlendirilmelidir.",
    },
    applications: {
      fa: ["اجزای مبدل حرارتی", "اتصالات فرآیندی", "قطعات پمپ", "بوش‌های سایشی"],
      en: ["Heat exchanger components", "Process fittings", "Pump parts", "Wear bushes"],
      tr: ["Isı değiştirici parçaları", "Proses bağlantıları", "Pompa parçaları", "Aşınma burçları"],
    },
    alloys: {
      fa: ["برنز", "آلومینیوم برنز", "برنج"],
      en: ["Bronze", "Aluminium bronze", "Brass"],
      tr: ["Bronz", "Alüminyum bronz", "Pirinç"],
    },
  },
  {
    slug: "marine",
    icon: "anchor",
    image: "products/tubes-red",
    name: {
      fa: "صنایع دریایی",
      en: "Marine Industry",
      tr: "Denizcilik",
    },
    lead: {
      fa: "مقاومت به آب دریا و خوردگی، مهم‌ترین انگیزه استفاده از آلیاژهای مس در تجهیزات دریایی است.",
      en: "Seawater resistance and corrosion performance are the main reasons copper alloys are used in marine equipment.",
      tr: "Deniz suyu direnci ve korozyon performansı, denizcilik ekipmanlarında bakır alaşımlarının kullanılmasının ana nedenidir.",
    },
    body: {
      fa: "آلومینیوم برنز و برنزهای چندجزئی در ساخت پروانه، پمپ‌های آب دریا، شیرآلات و قطعات مقاوم به خوردگی کاربرد دارند. ترکیب دقیق و عملیات حرارتی، مقاومت به خوردگی تنشی و سایش را تحت تأثیر قرار می‌دهد.",
      en: "Aluminium bronze and complex bronzes are used for propellers, seawater pumps, valves and corrosion-resistant components. Exact composition and heat treatment affect stress-corrosion and wear resistance.",
      tr: "Alüminyum bronz ve çok bileşenli bronzlar; pervane, deniz suyu pompaları, vanalar ve korozyona dirençli parçalarda kullanılır. Kesin bileşim ve ısıl işlem, gerilme korozyonu ve aşınma direncini etkiler.",
    },
    applications: {
      fa: ["پروانه و قطعات پروانه", "پمپ آب دریا", "شیرآلات دریایی", "بوش و شفت"],
      en: ["Propellers and propeller parts", "Seawater pumps", "Marine valves", "Bushes and shafts"],
      tr: ["Pervane ve pervane parçaları", "Deniz suyu pompaları", "Denizcilik vanaları", "Burç ve miller"],
    },
    alloys: {
      fa: ["آلومینیوم برنز", "برنز چندجزئی"],
      en: ["Aluminium bronze", "Complex bronze"],
      tr: ["Alüminyum bronz", "Çok bileşenli bronz"],
    },
  },
  {
    slug: "automotive",
    icon: "car",
    image: "products/components-still-life",
    name: {
      fa: "خودروسازی",
      en: "Automotive",
      tr: "Otomotiv",
    },
    lead: {
      fa: "قطعات سایشی، بوشینگ‌ها و اتصالات الکتریکی از کاربردهای شناخته‌شده آلیاژهای مس هستند.",
      en: "Wear parts, bushings and electrical connectors are well-known uses of copper alloys.",
      tr: "Aşınma parçaları, burçlar ve elektrik bağlantıları bakır alaşımlarının bilinen uygulamalarıdır.",
    },
    body: {
      fa: "برنج و برنز در ساخت همگام‌ساز گیربکس، بوشینگ، یاتاقان و اتصالات الکتریکی به‌کار می‌روند. قابلیت ماشین‌کاری و پایداری ابعادی، در این کاربردها تعیین‌کننده است.",
      en: "Brass and bronze are used in gearbox synchroniser rings, bushings, bearings and electrical connectors. Machinability and dimensional stability are decisive in these applications.",
      tr: "Pirinç ve bronz; şanzıman senkron halkaları, burçlar, yataklar ve elektrik bağlantılarında kullanılır. İşlenebilirlik ve boyutsal kararlılık bu uygulamalarda belirleyicidir.",
    },
    applications: {
      fa: ["رینگ همگام‌ساز", "بوشینگ و یاتاقان", "اتصالات الکتریکی", "قطعات شیر"],
      en: ["Synchroniser rings", "Bushings and bearings", "Electrical connectors", "Valve components"],
      tr: ["Senkron halkaları", "Burç ve yataklar", "Elektrik bağlantıları", "Vana parçaları"],
    },
    alloys: {
      fa: ["برنج", "برنز"],
      en: ["Brass", "Bronze"],
      tr: ["Pirinç", "Bronz"],
    },
  },
  {
    slug: "pumps-and-valves",
    icon: "gauge",
    image: "production/continuous-casting-operator",
    name: {
      fa: "پمپ‌سازی و شیرآلات",
      en: "Pump & Valve Manufacturing",
      tr: "Pompa ve Vana İmalatı",
    },
    lead: {
      fa: "ترکیب مقاومت به خوردگی، قابلیت ریخته‌گری و ماشین‌کاری، آلیاژهای مس را برای بدنه پمپ و شیر مناسب می‌کند.",
      en: "The combination of corrosion resistance, castability and machinability makes copper alloys suitable for pump and valve bodies.",
      tr: "Korozyon direnci, dökülebilirlik ve işlenebilirliğin birleşimi bakır alaşımlarını pompa ve vana gövdeleri için uygun kılar.",
    },
    body: {
      fa: "برنز و برنج در بدنه، پروانه، نشیمنگاه و بوش پمپ‌های صنعتی و شیرآلات به‌کار می‌روند. انتخاب آلیاژ باید با توجه به سیال کاری، دبی، فشار و شرایط سایش انجام شود.",
      en: "Bronze and brass are used in bodies, impellers, seats and bushes of industrial pumps and valves. Alloy selection should consider the working fluid, flow, pressure and wear conditions.",
      tr: "Bronz ve pirinç; endüstriyel pompa ve vanaların gövde, çark, yuva ve burçlarında kullanılır. Alaşım seçimi çalışma akışkanı, debi, basınç ve aşınma koşullarına göre yapılmalıdır.",
    },
    applications: {
      fa: ["بدنه پمپ و شیر", "پروانه پمپ", "نشیمنگاه شیر", "بوش و آب‌بند"],
      en: ["Pump and valve bodies", "Pump impellers", "Valve seats", "Bushes and glands"],
      tr: ["Pompa ve vana gövdeleri", "Pompa çarkları", "Vana yuvaları", "Burç ve salmastralar"],
    },
    alloys: {
      fa: ["برنز", "آلومینیوم برنز", "برنج"],
      en: ["Bronze", "Aluminium bronze", "Brass"],
      tr: ["Bronz", "Alüminyum bronz", "Pirinç"],
    },
  },
  {
    slug: "mechanical-engineering",
    icon: "cog",
    image: "products/brass-round-bars",
    name: {
      fa: "مهندسی مکانیک و ماشین‌سازی",
      en: "Mechanical Engineering",
      tr: "Makine İmalatı",
    },
    lead: {
      fa: "خواص سایشی و قابلیت ماشین‌کاری برنز، آن را برای قطعات انتقال حرکت مناسب می‌کند.",
      en: "The wear behaviour and machinability of bronze make it suitable for power-transmission components.",
      tr: "Bronzun aşınma davranışı ve işlenebilirliği, onu hareket iletim parçaları için uygun kılar.",
    },
    body: {
      fa: "برنزهای قلع‌دار و آلومینیوم برنز در چرخ‌دنده حلزونی، بوش، واشر سایشی و صفحات مقاوم به سایش کاربرد دارند. انتخاب گرید بر اساس بار، سرعت و شرایط روان‌کاری انجام می‌شود.",
      en: "Tin bronzes and aluminium bronze are used for worm wheels, bushes, wear washers and wear plates. Grade selection follows load, speed and lubrication conditions.",
      tr: "Kalay bronzları ve alüminyum bronz; sonsuz dişliler, burçlar, aşınma pulları ve plakalarında kullanılır. Kalite seçimi yük, hız ve yağlama koşullarına göre yapılır.",
    },
    applications: {
      fa: ["چرخ‌دنده حلزونی", "بوش و واشر سایشی", "صفحات مقاوم به سایش", "قطعات ماشین‌کاری‌شده"],
      en: ["Worm wheels", "Bushes and wear washers", "Wear plates", "Machined components"],
      tr: ["Sonsuz dişliler", "Burçlar ve aşınma pulları", "Aşınma plakaları", "İşlenmiş parçalar"],
    },
    alloys: {
      fa: ["برنز قلع‌دار", "آلومینیوم برنز", "برنج"],
      en: ["Tin bronze", "Aluminium bronze", "Brass"],
      tr: ["Kalay bronz", "Alüminyum bronz", "Pirinç"],
    },
  },
  {
    slug: "electrical-engineering",
    icon: "zap",
    image: "products/tubes-blue-detail",
    name: {
      fa: "صنایع برق و الکترونیک",
      en: "Electrical Engineering",
      tr: "Elektrik Mühendisliği",
    },
    lead: {
      fa: "هدایت الکتریکی بالا و مقاومت به خوردگی، مس و آلیاژهای آن را به انتخاب اصلی اتصالات برقی تبدیل کرده است.",
      en: "High electrical conductivity and corrosion resistance make copper and its alloys the default choice for electrical connections.",
      tr: "Yüksek elektriksel iletkenlik ve korozyon direnci, bakır ve alaşımlarını elektrik bağlantılarında temel seçenek yapar.",
    },
    body: {
      fa: "برنج در ترمینال‌ها، کانکتورها و قطعات کلید و پریز به‌کار می‌رود؛ قابلیت ماشین‌کاری دقیق و پایداری ابعادی در این کاربردها اهمیت دارد. میزان هدایت الکتریکی به ترکیب آلیاژ وابسته است.",
      en: "Brass is used in terminals, connectors and switchgear components, where precise machinability and dimensional stability matter. Electrical conductivity depends on alloy composition.",
      tr: "Pirinç; klemensler, konnektörler ve anahtar-priz parçalarında kullanılır; hassas işlenebilirlik ve boyutsal kararlılık burada önemlidir. Elektriksel iletkenlik alaşım bileşimine bağlıdır.",
    },
    applications: {
      fa: ["ترمینال و کانکتور", "قطعات کلید و پریز", "بوش‌های هادی", "قطعات اتصال زمین"],
      en: ["Terminals and connectors", "Switch and socket components", "Conductive bushes", "Earthing components"],
      tr: ["Klemensler ve konnektörler", "Anahtar ve priz parçaları", "İletken burçlar", "Topraklama parçaları"],
    },
    alloys: {
      fa: ["برنج", "مس آلیاژی"],
      en: ["Brass", "Copper alloy"],
      tr: ["Pirinç", "Bakır alaşımı"],
    },
  },
];

export function getIndustry(slug: string): Industry | undefined {
  return industries.find((industry) => industry.slug === slug);
}
