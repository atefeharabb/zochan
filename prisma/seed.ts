/**
 * Zouchan Copper Industries — seed.
 *
 * Principles:
 *  - No invented business facts. Capacity, headcount, certificates, export
 *    countries and chemical compositions are intentionally absent; they are
 *    added by the company through /admin once verified.
 *  - Idempotent: running it twice does not duplicate records.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { media } from "../src/content/media";
import { ROLE_DEFINITIONS, PERMISSIONS, ALL_PERMISSIONS } from "../src/server/permissions";

const prisma = new PrismaClient();

async function seedRoles() {
  for (const [key, label] of Object.entries(PERMISSIONS)) {
    const group = key.split(".")[0];
    await prisma.permission.upsert({
      where: { key },
      update: { label, group },
      create: { key, label, group },
    });
  }
  const permissions = await prisma.permission.findMany();
  const byKey = new Map(permissions.map((permission) => [permission.key, permission.id]));

  for (const definition of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { key: definition.key },
      update: { name: definition.name, description: definition.description },
      create: { key: definition.key, name: definition.name, description: definition.description, isSystem: true },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: (definition.permissions as readonly string[])
        .map((permissionKey) => byKey.get(permissionKey))
        .filter((permissionId): permissionId is string => Boolean(permissionId))
        .map((permissionId) => ({ roleId: role.id, permissionId })),
    });
    console.log(`  role ${definition.key}: ${definition.permissions.length} permissions`);
  }

  return prisma.role.findUniqueOrThrow({ where: { key: "super_admin" } });
}

async function seedAdmin(roleId: string) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    console.log("  no SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD — skipping administrator (use /admin/setup or npm run admin:create)");
    return null;
  }
  if (password.length < 12) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`  administrator ${email} already exists — left untouched`);
    return existing;
  }

  const user = await prisma.user.create({
    data: {
      email,
      name: process.env.SEED_ADMIN_NAME?.trim() || "Administrator",
      roleId,
      passwordHash: await bcrypt.hash(password, 12),
      isActive: true,
    },
  });
  console.log(`  administrator created: ${email}`);
  return user;
}

const CATEGORIES = [
  { slug: "brass-alloys", sort: 1, fa: "آلیاژهای برنج", en: "Brass Alloys", tr: "Pirinç Alaşımları" },
  { slug: "bronze-alloys", sort: 2, fa: "آلیاژهای برنز", en: "Bronze Alloys", tr: "Bronz Alaşımları" },
  { slug: "aluminium-bronze", sort: 3, fa: "آلومینیوم برنز", en: "Aluminium Bronze", tr: "Alüminyum Bronz" },
  { slug: "copper-alloy-profiles", sort: 4, fa: "مقاطع آلیاژی مس", en: "Copper Alloy Profiles", tr: "Bakır Alaşım Profilleri" },
  { slug: "brass-wire", sort: 5, fa: "سیم برنجی", en: "Brass Wire", tr: "Pirinç Tel" },
];

const PRODUCTS = [
  {
    slug: "brass-alloys",
    category: "brass-alloys",
    alloyCode: "CuZn",
    image: "products/brass-billets",
    featured: true,
    name: { fa: "آلیاژهای برنج", en: "Brass Alloys", tr: "Pirinç Alaşımları" },
    short: {
      fa: "آلیاژهای مس و روی برای ماشین‌کاری، شکل‌دهی و کاربردهای هادی.",
      en: "Copper-zinc alloys for machining, forming and conductive applications.",
      tr: "Talaşlı imalat, şekillendirme ve iletken uygulamalar için bakır-çinko alaşımları.",
    },
    description: {
      fa: "برنج خانواده‌ای از آلیاژهای مس و روی است که ترکیب آن، مجموعه‌ای از خواص مکانیکی، مقاومت به خوردگی و قابلیت ماشین‌کاری را در اختیار طراح قرار می‌دهد. نسبت مس به روی و افزودن عناصر جزئی، سختی، رنگ و رفتار شکل‌پذیری آلیاژ را تعیین می‌کند.\n\nگروه برنج ذوچن برای ساخت قطعات ماشین‌کاری‌شده، اتصالات، شیرآلات و قطعات صنعتی عمومی عرضه می‌شود. گرید نهایی، ابعاد و شرایط تحویل بر اساس نیاز فنی مشتری و در مرحله استعلام تعیین می‌شود.",
      en: "Brass is a family of copper-zinc alloys whose composition gives designers a practical balance of mechanical strength, corrosion resistance and machinability. The copper-to-zinc ratio, together with minor additions, sets hardness, colour and forming behaviour.\n\nZouchan supplies brass for machined components, fittings, valves and general industrial parts. The final grade, dimensions and delivery condition are agreed during the technical review of each enquiry rather than published as a fixed catalogue range.",
      tr: "Pirinç, bakır-çinko alaşımları ailesidir ve bileşimi tasarımcıya mekanik dayanım, korozyon direnci ile işlenebilirlik arasında pratik bir denge sunar. Bakır/çinko oranı ve küçük ilaveler sertliği, rengi ve şekillendirme davranışını belirler.\n\nZouchan pirinci işlenmiş parçalar, bağlantı elemanları, vanalar ve genel endüstriyel parçalar için tedarik eder. Nihai kalite, ölçüler ve teslim durumu, sabit bir katalog aralığı olarak yayınlanmak yerine her talebin teknik incelemesinde kararlaştırılır.",
    },
    applications: {
      fa: "شیرآلات و اتصالات، قطعات ماشین‌کاری‌شده، تجهیزات برقی و الکترونیکی، قطعات تزئینی و معماری.",
      en: "Valves and fittings, machined components, electrical and electronic hardware, architectural and decorative parts.",
      tr: "Vanalar ve bağlantı parçaları, işlenmiş parçalar, elektrik-elektronik donanımı, mimari ve dekoratif parçalar.",
    },
  },
  {
    slug: "bronze-alloys",
    category: "bronze-alloys",
    alloyCode: "CuSn",
    image: "products/brass-round-bars",
    featured: true,
    name: { fa: "آلیاژهای برنز", en: "Bronze Alloys", tr: "Bronz Alaşımları" },
    short: {
      fa: "آلیاژهای مس و قلع با مقاومت سایشی و رفتار مناسب در بارگذاری.",
      en: "Copper-tin alloys with wear resistance and stable behaviour under load.",
      tr: "Aşınma direnci ve yük altında kararlı davranış sunan bakır-kalay alaşımları.",
    },
    description: {
      fa: "برنز بر پایه مس و قلع است و با افزودن عناصری مانند روی، فسفر یا سرب، خانواده‌ای گسترده از آلیاژها شکل می‌گیرد. این آلیاژها در کاربردهای نیازمند مقاومت سایشی، هدایت حرارتی و پایداری ابعادی کاربرد دارند.\n\nانتخاب گرید برنز به شرایط کاری قطعه — بار، سرعت لغزش، محیط و روش ساخت — وابسته است. مشخصات نهایی پس از بررسی نقشه یا مشخصات فنی مشتری اعلام می‌شود.",
      en: "Bronze is based on copper and tin; additions such as zinc, phosphorus or lead create a broad family of alloys. They are used where wear resistance, thermal conductivity and dimensional stability matter.\n\nGrade selection depends on the working conditions of the part — load, sliding speed, environment and manufacturing route. Final specifications are confirmed after reviewing the customer's drawing or technical requirement.",
      tr: "Bronz, bakır ve kalay temellidir; çinko, fosfor veya kurşun gibi ilaveler geniş bir alaşım ailesi oluşturur. Aşınma direnci, ısıl iletkenlik ve boyutsal kararlılığın önemli olduğu uygulamalarda kullanılır.\n\nKalite seçimi parçanın çalışma koşullarına — yük, kayma hızı, ortam ve üretim yöntemi — bağlıdır. Nihai özellikler, müşterinin çizimi veya teknik şartnamesi incelendikten sonra teyit edilir.",
    },
    applications: {
      fa: "بوشینگ و یاتاقان‌های ساده، چرخ‌دنده، قطعات پمپ، شیرآلات دریایی و تجهیزات مقاوم به سایش.",
      en: "Bushes and plain bearings, gears, pump components, marine fittings and wear-resistant equipment.",
      tr: "Burçlar ve kaymalı yataklar, dişliler, pompa parçaları, denizcilik bağlantıları ve aşınmaya dayanıklı ekipman.",
    },
  },
  {
    slug: "aluminium-bronze",
    category: "aluminium-bronze",
    alloyCode: "CuAl",
    image: "products/components-still-life",
    featured: true,
    name: { fa: "آلومینیوم برنز", en: "Aluminium Bronze", tr: "Alüminyum Bronz" },
    short: {
      fa: "آلیاژ مس و آلومینیوم با استحکام بالا و مقاومت به خوردگی دریایی.",
      en: "Copper-aluminium alloys with high strength and marine corrosion resistance.",
      tr: "Yüksek dayanım ve deniz ortamı korozyon direnci sunan bakır-alüminyum alaşımları.",
    },
    description: {
      fa: "آلومینیوم برنز با افزودن آلومینیوم به مس ساخته می‌شود و در حالت‌های تک‌فازی و دوفازی عرضه می‌شود. ترکیب استحکام بالا، مقاومت به خوردگی در آب دریا و مقاومت به سایش، آن را برای تجهیزات سنگین مناسب می‌کند.\n\nافزودن آهن، نیکل یا منگنز ریزساختار را اصلاح می‌کند. شرایط دقیق ریخته‌گری، عملیات حرارتی و آزمون‌ها باید بر اساس کاربرد و استاندارد مورد توافق تعیین شود.",
      en: "Aluminium bronze is produced by adding aluminium to copper and is supplied in single-phase and two-phase conditions. The combination of high strength, seawater corrosion resistance and wear resistance suits demanding equipment.\n\nIron, nickel or manganese additions refine the microstructure. Exact casting, heat-treatment and testing conditions are agreed against the application and the relevant standard.",
      tr: "Alüminyum bronz, bakıra alüminyum ilavesiyle üretilir ve tek fazlı ile iki fazlı durumlarda tedarik edilir. Yüksek dayanım, deniz suyu korozyon direnci ve aşınma direnci birleşimi ağır ekipmanlar için uygundur.\n\nDemir, nikel veya manganez ilaveleri içyapıyı iyileştirir. Döküm, ısıl işlem ve test koşulları uygulamaya ve ilgili standarda göre kararlaştırılır.",
    },
    applications: {
      fa: "پروانه و پمپ دریایی، شیرآلات صنعتی، قطعات مقاوم به سایش، تجهیزات نفت و گاز و اتصالات سنگین.",
      en: "Marine propellers and pumps, industrial valves, wear parts, oil and gas equipment and heavy fittings.",
      tr: "Deniz pervaneleri ve pompaları, endüstriyel vanalar, aşınma parçaları, petrol ve gaz ekipmanları, ağır bağlantılar.",
    },
  },
  {
    slug: "copper-alloy-profiles",
    category: "copper-alloy-profiles",
    alloyCode: "Profiles",
    image: "products/tube-stack",
    featured: true,
    name: { fa: "مقاطع آلیاژی مس", en: "Copper Alloy Profiles", tr: "Bakır Alaşım Profilleri" },
    short: {
      fa: "مقاطع گرد، توخالی و شکل‌دار تولیدشده با ریخته‌گری مداوم افقی.",
      en: "Round, hollow and shaped sections produced by horizontal continuous casting.",
      tr: "Yatay sürekli dökümle üretilen yuvarlak, içi boş ve profilli kesitler.",
    },
    description: {
      fa: "مقاطع آلیاژی، محصول نیمه‌ساخته‌ای است که در ادامه مسیر به قطعه نهایی تبدیل می‌شود. ریخته‌گری مداوم افقی امکان تولید پیوسته مقطع با سطح مقطع یکنواخت و ریزساختار کنترل‌شده را فراهم می‌کند.\n\nشکل مقطع، ابعاد و آلیاژ بر اساس نقشه یا نیاز مشتری تعیین می‌شود. آزمون ترکیب شیمیایی و کنترل ابعاد، بخشی از فرآیند تحویل است.",
      en: "Alloy profiles are semi-finished products that become finished parts downstream. Horizontal continuous casting enables continuous production with a consistent cross-section and a controlled microstructure.\n\nSection shape, dimensions and alloy are defined from the customer's drawing or requirement. Chemical composition testing and dimensional control are part of the delivery process.",
      tr: "Alaşım profilleri, nihai parçaya dönüşen yarı mamul ürünlerdir. Yatay sürekli döküm, tutarlı kesit ve kontrollü içyapı ile sürekli üretim sağlar.\n\nKesit şekli, ölçüler ve alaşım müşterinin çizimi veya gereksinimine göre belirlenir. Kimyasal bileşim testi ve boyut kontrolü teslim sürecinin parçasıdır.",
    },
    applications: {
      fa: "قطعات ماشین‌کاری‌شده، اتصالات صنعتی، قطعات برق، شیرآلات و اجزای سازه‌ای.",
      en: "Machined components, industrial fittings, electrical parts, valves and structural elements.",
      tr: "İşlenmiş parçalar, endüstriyel bağlantılar, elektrik parçaları, vanalar ve yapısal elemanlar.",
    },
  },
  {
    slug: "brass-wire",
    category: "brass-wire",
    alloyCode: "CuZn wire",
    image: "products/brass-rods-bundle",
    featured: true,
    name: { fa: "سیم برنجی", en: "Brass Wire", tr: "Pirinç Tel" },
    short: {
      fa: "سیم برنجی برای شکل‌دهی، برش، پیچ و کاربردهای هادی.",
      en: "Brass wire for forming, cutting, fasteners and conductive uses.",
      tr: "Şekillendirme, kesme, bağlantı elemanları ve iletken kullanımlar için pirinç tel.",
    },
    description: {
      fa: "سیم برنجی از کشش مفتول آلیاژی تولید می‌شود و در قطرها و حالت‌های مکانیکی مختلف عرضه می‌گردد. قطر، گِیج و شرایط سطح، بر قابلیت شکل‌دهی و کاربرد نهایی اثر می‌گذارد.\n\nمشخصات موردنیاز — آلیاژ، قطر، تحمل ابعادی، بسته‌بندی — در مرحله استعلام با کارشناسان فنی نهایی می‌شود.",
      en: "Brass wire is produced by drawing alloy rod and is supplied in a range of diameters and tempers. Diameter, gauge and surface condition affect formability and the end use.\n\nAlloy, diameter, dimensional tolerance and packaging are finalised with the technical team during the enquiry.",
      tr: "Pirinç tel, alaşım çubuğun çekilmesiyle üretilir ve çeşitli çaplarda ve sertlik durumlarında tedarik edilir. Çap, kalınlık ve yüzey durumu şekillendirilebilirliği ve nihai kullanımı etkiler.\n\nAlaşım, çap, boyutsal tolerans ve ambalaj teknik ekiple talep aşamasında netleştirilir.",
    },
    applications: {
      fa: "پیچ و مهره، قطعات الکتریکی، توری و مش، برش و شکل‌دهی سرد و تزئینات.",
      en: "Fasteners, electrical components, mesh and gauze, cold forming and cutting, decorative applications.",
      tr: "Bağlantı elemanları, elektrik parçaları, tel örgü ve elek, soğuk şekillendirme ve kesme, dekoratif uygulamalar.",
    },
  },
];

const ARTICLES = [
  {
    slug: "copper-alloys-introduction",
    category: "metallurgy",
    cover: "products/tubes-red",
    fa: {
      title: "آلیاژهای مس: از خواص پایه تا انتخاب صنعتی",
      excerpt: "مس و آلیاژهای آن چگونه انتخاب می‌شوند و چه پارامترهایی در تصمیم مهندسی اثر دارد.",
      content:
        "## چرا مس پایه بسیاری از آلیاژهای صنعتی است\n\nمس هدایت الکتریکی و حرارتی بالایی دارد و در برابر خوردگی جوی مقاوم است. افزودن عناصر آلیاژی، این خواص پایه را در جهت نیاز کاربرد تغییر می‌دهد.\n\n## نقش عناصر آلیاژی\n\n- **روی:** استحکام و قابلیت ماشین‌کاری را افزایش می‌دهد و رنگ آلیاژ را تغییر می‌دهد.\n- **قلع:** مقاومت سایشی و رفتار یاتاقانی را بهبود می‌دهد.\n- **آلومینیوم:** استحکام و مقاومت به خوردگی دریایی را بالا می‌برد.\n- **نیکل و آهن:** ریزساختار را اصلاح و پایداری در دماهای بالاتر را بهتر می‌کنند.\n\n## انتخاب مهندسی\n\nانتخاب آلیاژ با چهار پرسش آغاز می‌شود: محیط کار، بار وارده، روش ساخت و الزامات سطح. پاسخ این پرسش‌ها، گرید و شرایط تحویل را مشخص می‌کند.\n\n## جمع‌بندی\n\nآلیاژ مناسب، آلیاژی است که خواص آن با شرایط واقعی کار قطعه هم‌خوانی داشته باشد؛ نه صرفاً آلیاژی با بالاترین عدد در جدول خواص.",
    },
    en: {
      title: "Copper alloys: from base properties to industrial selection",
      excerpt: "How copper alloys are selected and which parameters drive the engineering decision.",
      content:
        "## Why copper underpins so many industrial alloys\n\nCopper offers high electrical and thermal conductivity and good resistance to atmospheric corrosion. Alloying elements redirect those base properties towards the needs of a specific application.\n\n## What the alloying elements do\n\n- **Zinc:** raises strength and machinability and shifts the colour of the alloy.\n- **Tin:** improves wear resistance and bearing behaviour.\n- **Aluminium:** increases strength and seawater corrosion resistance.\n- **Nickel and iron:** refine the microstructure and improve stability at higher temperatures.\n\n## The engineering choice\n\nSelection starts with four questions: the working environment, the applied load, the manufacturing route and the surface requirement. Together they define the grade and delivery condition.\n\n## In summary\n\nThe right alloy is the one whose properties match the real working conditions of the part — not simply the one with the highest number in a property table.",
    },
    tr: {
      title: "Bakır alaşımları: temel özelliklerden endüstriyel seçime",
      excerpt: "Bakır alaşımları nasıl seçilir ve mühendislik kararını hangi parametreler belirler.",
      content:
        "## Bakır neden bu kadar çok endüstriyel alaşımın temelidir\n\nBakır yüksek elektrik ve ısı iletkenliği ile atmosferik korozyona karşı iyi direnç sunar. Alaşım elementleri bu temel özellikleri uygulamanın ihtiyacına göre yönlendirir.\n\n## Alaşım elementlerinin işlevi\n\n- **Çinko:** dayanımı ve işlenebilirliği artırır, alaşımın rengini değiştirir.\n- **Kalay:** aşınma direncini ve yataklama davranışını iyileştirir.\n- **Alüminyum:** dayanımı ve deniz suyu korozyon direncini yükseltir.\n- **Nikel ve demir:** içyapıyı iyileştirir, yüksek sıcaklıklarda kararlılığı artırır.\n\n## Mühendislik seçimi\n\nSeçim dört soruyla başlar: çalışma ortamı, etkiyen yük, üretim yöntemi ve yüzey gereksinimi. Bu yanıtlar kaliteyi ve teslim durumunu belirler.\n\n## Özet\n\nDoğru alaşım, özellikleri parçanın gerçek çalışma koşullarıyla örtüşen alaşımdır — bir özellik tablosundaki en yüksek sayıya sahip olan değil.",
    },
  },
  {
    slug: "brass-vs-bronze",
    category: "metallurgy",
    cover: "products/brass-billets",
    fa: {
      title: "تفاوت برنج و برنز در انتخاب مواد",
      excerpt: "دو خانواده پرکاربرد آلیاژ مس؛ شباهت‌ها، تفاوت‌ها و معیارهای انتخاب.",
      content:
        "## تعریف کوتاه\n\nبرنج آلیاژ مس و روی است؛ برنز آلیاژ مس و قلع (و در تعریف صنعتی گسترده‌تر، آلیاژهای مس با آلومینیوم، سیلیسیم یا نیکل).\n\n## رنگ و ظاهر\n\nبرنج طیف زرد تا طلایی دارد و در محیط‌های شهری به سمت قهوه‌ای می‌رود. برنز معمولاً قرمزتر یا قهوه‌ای‌تر است و لایه اکسیدی پایدارتری می‌سازد.\n\n## رفتار مهندسی\n\n- برنج قابلیت ماشین‌کاری و شکل‌دهی سرد خوبی دارد و در اتصالات و قطعات دقیق پرکاربرد است.\n- برنز مقاومت سایشی و یاتاقانی بهتری ارائه می‌دهد و در بارهای لغزشی انتخاب اول است.\n\n## نکته انتخاب\n\nاگر قطعه در تماس لغزشی با بار متوسط تا بالا کار می‌کند، برنز گزینه منطقی‌تری است. اگر ماشین‌کاری سریع، اتصال رزوه‌ای و شکل‌دهی سرد اولویت دارد، برنج پاسخ می‌دهد.",
    },
    en: {
      title: "Brass versus bronze when specifying material",
      excerpt: "Two widely used copper alloy families: similarities, differences and selection criteria.",
      content:
        "## A short definition\n\nBrass is a copper-zinc alloy. Bronze is a copper-tin alloy — and, in the broader industrial usage, copper alloyed with aluminium, silicon or nickel.\n\n## Colour and appearance\n\nBrass ranges from yellow to gold and darkens towards brown in urban atmospheres. Bronze is usually redder or browner and develops a more stable oxide layer.\n\n## Engineering behaviour\n\n- Brass offers good machinability and cold forming and is widely used in fittings and precise components.\n- Bronze delivers better wear and bearing performance and is the first choice under sliding loads.\n\n## Selection note\n\nWhen a part runs in sliding contact under moderate to high load, bronze is the more logical choice. When fast machining, threaded connections and cold forming dominate, brass is the answer.",
    },
    tr: {
      title: "Malzeme seçiminde pirinç ve bronz farkı",
      excerpt: "Yaygın iki bakır alaşımı ailesi: benzerlikler, farklar ve seçim ölçütleri.",
      content:
        "## Kısa tanım\n\nPirinç bir bakır-çinko alaşımıdır. Bronz ise bakır-kalay alaşımıdır; daha geniş endüstriyel kullanımda alüminyum, silisyum veya nikel ile alaşımlanmış bakırı da kapsar.\n\n## Renk ve görünüm\n\nPirinç sarıdan altın tonuna uzanır ve kentsel atmosferde kahverengiye koyulaşır. Bronz genellikle daha kırmızı veya kahverengidir ve daha kararlı bir oksit tabakası oluşturur.\n\n## Mühendislik davranışı\n\n- Pirinç iyi işlenebilirlik ve soğuk şekillendirme sunar; bağlantı parçaları ve hassas parçalarda yaygındır.\n- Bronz daha iyi aşınma ve yataklama performansı verir; kayma yükleri altında ilk tercihtir.\n\n## Seçim notu\n\nParça orta-yüksek yük altında kayma temasında çalışıyorsa bronz daha mantıklıdır. Hızlı işleme, dişli bağlantı ve soğuk şekillendirme öncelikliyse pirinç yanıt verir.",
    },
  },
  {
    slug: "horizontal-continuous-casting",
    category: "technology",
    cover: "production/cast-bar-rollers",
    fa: {
      title: "ریخته‌گری مداوم افقی: اصول فرآیند و پارامترهای کلیدی",
      excerpt: "چرا ریخته‌گری مداوم افقی برای تولید مقاطع آلیاژی مس انتخاب می‌شود.",
      content:
        "## اصل فرآیند\n\nدر ریخته‌گری مداوم افقی، مذاب از کوره به یک قالب خنک‌شونده افقی هدایت می‌شود و مقطع به‌صورت پیوسته از قالب خارج و کشیده می‌شود. برش در انتهای خط، مقطع را به طول‌های قابل حمل تقسیم می‌کند.\n\n## پارامترهای اثرگذار\n\n- **دمای مذاب:** بر پر شدن قالب و انقباض اثر می‌گذارد.\n- **سرعت کشش:** تعادل بین بهره‌وری و کیفیت سطح را تعیین می‌کند.\n- **خنک‌کاری اولیه و ثانویه:** ریزساختار و یکنواختی مقطع را کنترل می‌کند.\n- **نوسان قالب:** جدایش گازها و کیفیت سطح را بهبود می‌دهد.\n\n## مزیت‌ها\n\nتولید پیوسته، بهره‌وری مواد بالاتر نسبت به ریخته‌گری در قالب‌های منفرد و امکان تولید مقاطع بلند با سطح مقطع یکنواخت.\n\n## کنترل کیفیت\n\nنمونه‌گیری برای آنالیز شیمیایی، بازرسی ابعادی و بررسی سطح، ایستگاه‌های اصلی کنترل در این خط هستند.",
    },
    en: {
      title: "Horizontal continuous casting: process principles and key parameters",
      excerpt: "Why horizontal continuous casting is chosen for copper alloy sections.",
      content:
        "## Process principle\n\nIn horizontal continuous casting, molten alloy flows from the furnace into a water-cooled horizontal mould; the section leaves the mould continuously and is withdrawn along the line. A saw at the end cuts it into transportable lengths.\n\n## Parameters that matter\n\n- **Melt temperature:** affects mould filling and solidification shrinkage.\n- **Drawing speed:** balances productivity against surface quality.\n- **Primary and secondary cooling:** control microstructure and section uniformity.\n- **Mould oscillation:** helps gas release and surface finish.\n\n## Advantages\n\nContinuous output, higher material yield than individual mould casting, and the ability to produce long sections with a consistent cross-section.\n\n## Quality control\n\nSampling for chemical analysis, dimensional inspection and surface examination are the principal control stations on the line.",
    },
    tr: {
      title: "Yatay sürekli döküm: süreç ilkeleri ve kilit parametreler",
      excerpt: "Bakır alaşım kesitlerinde yatay sürekli döküm neden seçilir.",
      content:
        "## Süreç ilkesi\n\nYatay sürekli dökümde ergimiş alaşım fırından su soğutmalı yatay kalıba akar; kesit kalıptan sürekli çıkar ve hat boyunca çekilir. Hat sonundaki testere kesiti taşınabilir boylara ayırır.\n\n## Önemli parametreler\n\n- **Eriyik sıcaklığı:** kalıp dolgusu ve büzülmeyi etkiler.\n- **Çekme hızı:** verimlilik ile yüzey kalitesi arasında denge kurar.\n- **Birincil ve ikincil soğutma:** içyapıyı ve kesit homojenliğini kontrol eder.\n- **Kalıp salınımı:** gaz çıkışını ve yüzey kalitesini iyileştirir.\n\n## Avantajlar\n\nSürekli üretim, tekli kalıp dökümüne göre daha yüksek malzeme verimi ve tutarlı kesitle uzun profiller üretebilme.\n\n## Kalite kontrol\n\nKimyasal analiz için numune alma, boyut muayenesi ve yüzey incelemesi hattın ana kontrol istasyonlarıdır.",
    },
  },
  {
    slug: "quality-control-in-alloy-production",
    category: "quality",
    cover: "quality/control-panel",
    fa: {
      title: "کنترل کیفیت در تولید آلیاژ: از مذاب تا مقطع",
      excerpt: "ایستگاه‌های کنترل، پارامترهای اندازه‌گیری و نقش مستندسازی در تحویل.",
      content:
        "## چرا کنترل کیفیت از مذاب آغاز می‌شود\n\nترکیب شیمیایی مذاب، سرنوشت خواص نهایی را تعیین می‌کند. اصلاح ترکیب پس از انجماد دشوار و پرهزینه است؛ بنابراین نمونه‌گیری پیش از ریخته‌گری انجام می‌شود.\n\n## ایستگاه‌های کنترل\n\n1. **ورودی مواد:** بازرسی مواد اولیه و تأیید گواهی‌های تأمین‌کننده.\n2. **مذاب:** آنالیز شیمیایی و تنظیم ترکیب.\n3. **ریخته‌گری:** پایش دما و سرعت، بررسی سطح و یکنواختی.\n4. **مقطع نهایی:** کنترل ابعاد، بررسی سطح و آزمون‌های مورد توافق.\n\n## مستندسازی\n\nهر بچ تولید باید قابل ردیابی باشد: ترکیب، پارامترهای فرآیند و نتایج آزمون. این زنجیره، پاسخ به ادعای کیفیت را ممکن می‌کند.\n\n## آزمون‌ها\n\nدامنه آزمون‌ها — شیمیایی، مکانیکی یا غیرمخرب — بر اساس توافق با مشتری و استاندارد مرجع تعیین می‌شود.",
    },
    en: {
      title: "Quality control in alloy production: from melt to section",
      excerpt: "Control stations, measured parameters and the role of documentation in delivery.",
      content:
        "## Why quality control begins with the melt\n\nMelt chemistry determines the final properties. Correcting composition after solidification is difficult and expensive, so sampling happens before casting.\n\n## Control stations\n\n1. **Incoming material:** inspection of raw material and verification of supplier certificates.\n2. **Melt:** chemical analysis and composition adjustment.\n3. **Casting:** monitoring temperature and speed, checking surface and uniformity.\n4. **Finished section:** dimensional control, surface examination and agreed tests.\n\n## Documentation\n\nEvery production batch must be traceable: composition, process parameters and test results. That chain is what makes a quality claim verifiable.\n\n## Testing\n\nThe test scope — chemical, mechanical or non-destructive — is agreed with the customer and defined against the reference standard.",
    },
    tr: {
      title: "Alaşım üretiminde kalite kontrol: eriyikten kesite",
      excerpt: "Kontrol istasyonları, ölçülen parametreler ve teslimde dokümantasyonun rolü.",
      content:
        "## Kalite kontrol neden eriyikte başlar\n\nEriyik kimyası nihai özellikleri belirler. Katılaşmadan sonra bileşimi düzeltmek zor ve maliyetlidir; bu nedenle numune dökümden önce alınır.\n\n## Kontrol istasyonları\n\n1. **Gelen malzeme:** hammadde muayenesi ve tedarikçi sertifikalarının doğrulanması.\n2. **Eriyik:** kimyasal analiz ve bileşim ayarı.\n3. **Döküm:** sıcaklık ve hız takibi, yüzey ve homojenlik kontrolü.\n4. **Nihai kesit:** boyut kontrolü, yüzey muayenesi ve kararlaştırılan testler.\n\n## Dokümantasyon\n\nHer üretim partisi izlenebilir olmalıdır: bileşim, süreç parametreleri ve test sonuçları. Kalite iddiasını doğrulanabilir kılan bu zincirdir.\n\n## Testler\n\nKimyasal, mekanik veya tahribatsız test kapsamı müşteriyle kararlaştırılır ve referans standarda göre tanımlanır.",
    },
  },
];

const FAQS = [
  {
    fa: { q: "برای دریافت استعلام قیمت چه اطلاعاتی لازم است؟", a: "آلیاژ، شکل مقطع، ابعاد، مقدار سفارش و مقصد تحویل. اگر نقشه یا مشخصات فنی دارید، در مرحله آخر استعلام بارگذاری کنید." },
    en: { q: "What information do I need to request a quote?", a: "The alloy, section shape, dimensions, order quantity and delivery destination. If you have a drawing or technical specification, attach it in the last step of the quote request." },
    tr: { q: "Fiyat teklifi için hangi bilgiler gerekli?", a: "Alaşım, kesit şekli, ölçüler, sipariş miktarı ve teslim yeri. Çizim veya teknik şartnameniz varsa talebin son adımında ekleyebilirsiniz." },
  },
  {
    fa: { q: "آیا امکان تولید بر اساس نقشه مشتری وجود دارد؟", a: "درخواست خود را با نقشه یا مشخصات فنی ارسال کنید؛ امکان‌سنجی و شرایط فنی پس از بررسی اعلام می‌شود." },
    en: { q: "Can you produce to a customer drawing?", a: "Submit your request with the drawing or technical specification; feasibility and technical conditions are confirmed after review." },
    tr: { q: "Müşteri çizimine göre üretim yapılabilir mi?", a: "Talebinizi çizim veya teknik şartname ile iletin; fizibilite ve teknik koşullar incelemeden sonra bildirilir." },
  },
  {
    fa: { q: "مدارک فنی همراه محموله ارائه می‌شود؟", a: "مستندات تحویل بر اساس توافق هر سفارش تعیین می‌شود. گزارش آنالیز شیمیایی و کنترل ابعاد از جمله مدارک قابل ارائه است." },
    en: { q: "Are technical documents supplied with the shipment?", a: "Delivery documentation is agreed per order. Chemical analysis reports and dimensional control records are among the documents that can be supplied." },
    tr: { q: "Sevkiyatla birlikte teknik belgeler veriliyor mu?", a: "Teslim dokümantasyonu her sipariş için kararlaştırılır. Kimyasal analiz raporları ve boyut kontrol kayıtları sağlanabilecek belgeler arasındadır." },
  },
  {
    fa: { q: "حداقل مقدار سفارش چقدر است؟", a: "حداقل مقدار به آلیاژ، مقطع و شرایط تولید بستگی دارد و در مرحله بررسی استعلام اعلام می‌شود." },
    en: { q: "What is the minimum order quantity?", a: "The minimum depends on the alloy, section and production setup, and is confirmed when your enquiry is reviewed." },
    tr: { q: "Minimum sipariş miktarı nedir?", a: "Minimum miktar alaşıma, kesite ve üretim düzenine bağlıdır ve talebiniz incelendiğinde bildirilir." },
  },
  {
    fa: { q: "چگونه از وضعیت درخواست خود مطلع شوم؟", a: "پس از ثبت استعلام یک کد پیگیری دریافت می‌کنید. کارشناسان فروش از طریق ایمیل یا تلفن وضعیت را اطلاع می‌دهند." },
    en: { q: "How do I follow up on my request?", a: "You receive a tracking code when the request is submitted. The sales team updates you by email or phone as the request progresses." },
    tr: { q: "Talebimin durumunu nasıl öğrenirim?", a: "Talep gönderildiğinde bir takip kodu alırsınız. Satış ekibi süreç ilerledikçe e-posta veya telefonla bilgi verir." },
  },
  {
    fa: { q: "آیا بازدید از کارخانه امکان‌پذیر است؟", a: "بازدیدهای صنعتی با هماهنگی قبلی انجام می‌شود. برای هماهنگی از صفحه تماس با ما درخواست خود را ثبت کنید." },
    en: { q: "Is a factory visit possible?", a: "Industrial visits are arranged in advance. Submit a request through the contact page to coordinate a date." },
    tr: { q: "Fabrika ziyareti mümkün mü?", a: "Endüstriyel ziyaretler önceden planlanır. Tarih koordinasyonu için iletişim sayfasından talep oluşturun." },
  },
];

const PAGES = [
  {
    slug: "privacy",
    fa: {
      title: "سیاست حفظ حریم خصوصی",
      content:
        "## اطلاعاتی که دریافت می‌کنیم\n\nهنگام ارسال فرم تماس یا استعلام قیمت، اطلاعاتی مانند نام، نام شرکت، ایمیل، تلفن، کشور و متن پیام ثبت می‌شود. فایل‌های فنی ارسالی نیز در همین چارچوب نگهداری می‌شوند.\n\n## استفاده از اطلاعات\n\nاین اطلاعات تنها برای پاسخ به درخواست، بررسی فنی و پیگیری تجاری استفاده می‌شود و در اختیار شخص ثالث قرار نمی‌گیرد، مگر در چارچوب الزامات قانونی.\n\n## نگهداری و امنیت\n\nدسترسی به درخواست‌ها محدود به کاربران مجاز پنل مدیریت است. فایل‌های فنی مشتریان خارج از مسیر عمومی وب‌سایت ذخیره می‌شوند.\n\n## حقوق شما\n\nبرای اصلاح یا حذف اطلاعات خود می‌توانید از طریق اطلاعات تماس سایت با ما در ارتباط باشید.",
      seo: "سیاست حفظ حریم خصوصی شرکت صنایع مس ذوچن",
    },
    en: {
      title: "Privacy policy",
      content:
        "## What we collect\n\nWhen you submit a contact form or a quote request we store information such as your name, company, email, phone, country and message. Technical files you attach are handled under the same policy.\n\n## How we use it\n\nYour information is used only to answer the request, carry out technical review and follow up commercially. It is not shared with third parties except where legally required.\n\n## Retention and security\n\nAccess to requests is limited to authorised admin users. Customer technical files are stored outside the public web root.\n\n## Your rights\n\nTo correct or delete your information, contact us using the details published on this website.",
      seo: "Privacy policy of Zouchan Copper Industries",
    },
    tr: {
      title: "Gizlilik politikası",
      content:
        "## Hangi bilgileri topluyoruz\n\nİletişim formu veya fiyat teklifi talebi gönderdiğinizde ad, şirket, e-posta, telefon, ülke ve mesaj gibi bilgiler saklanır. Eklediğiniz teknik dosyalar da aynı politika kapsamında işlenir.\n\n## Bilgilerin kullanımı\n\nBilgileriniz yalnızca talebinizi yanıtlamak, teknik inceleme yapmak ve ticari takip için kullanılır. Yasal zorunluluklar dışında üçüncü taraflarla paylaşılmaz.\n\n## Saklama ve güvenlik\n\nTaleplere erişim yalnızca yetkili yönetici kullanıcılarla sınırlıdır. Müşteri teknik dosyaları web kök dizini dışında saklanır.\n\n## Haklarınız\n\nBilgilerinizi düzeltmek veya silmek için sitede yayınlanan iletişim bilgilerinden bize ulaşabilirsiniz.",
      seo: "Zouchan Bakır Sanayi gizlilik politikası",
    },
  },
  {
    slug: "terms",
    fa: {
      title: "قوانین و شرایط استفاده",
      content:
        "## دامنه کاربرد\n\nاین وب‌سایت برای معرفی توانمندی‌ها و محصولات شرکت و دریافت درخواست‌های صنعتی طراحی شده است.\n\n## صحت اطلاعات فنی\n\nاطلاعات منتشرشده در این سایت جنبه معرفی دارد. مشخصات قطعی هر محصول، ابعاد، تحمل‌ها و شرایط تحویل تنها در پیش‌نویس قرارداد یا پیش‌فاکتور تأییدشده معتبر است.\n\n## استعلام قیمت\n\nثبت استعلام به معنای ایجاد تعهد خرید یا فروش نیست. قیمت‌ها بر اساس مشخصات نهایی و شرایط بازار اعلام می‌شوند.\n\n## مالکیت معنوی\n\nمحتوای متنی و تصویری این سایت متعلق به شرکت است و استفاده تجاری از آن بدون اجازه کتبی مجاز نیست.",
      seo: "قوانین و شرایط استفاده — صنایع مس ذوچن",
    },
    en: {
      title: "Terms of use",
      content:
        "## Scope\n\nThis website presents the company's capabilities and products and collects industrial enquiries.\n\n## Accuracy of technical information\n\nInformation published here is descriptive. Final specifications, dimensions, tolerances and delivery conditions are valid only in an approved quotation or contract.\n\n## Quote requests\n\nSubmitting a request does not create a purchase or supply obligation. Prices are issued against final specifications and current market conditions.\n\n## Intellectual property\n\nText and imagery on this site belong to the company; commercial reuse requires written permission.",
      seo: "Terms of use — Zouchan Copper Industries",
    },
    tr: {
      title: "Kullanım koşulları",
      content:
        "## Kapsam\n\nBu web sitesi şirketin yeteneklerini ve ürünlerini tanıtır ve endüstriyel talepler toplar.\n\n## Teknik bilgilerin doğruluğu\n\nBurada yayınlanan bilgiler tanıtım amaçlıdır. Nihai özellikler, ölçüler, toleranslar ve teslim koşulları yalnızca onaylanmış teklif veya sözleşmede geçerlidir.\n\n## Fiyat teklifi talepleri\n\nTalep göndermek satın alma veya tedarik yükümlülüğü doğurmaz. Fiyatlar nihai özelliklere ve güncel piyasa koşullarına göre verilir.\n\n## Fikri mülkiyet\n\nBu sitedeki metin ve görseller şirkete aittir; ticari kullanım yazılı izin gerektirir.",
      seo: "Kullanım koşulları — Zouchan Bakır Sanayi",
    },
  },
];

const EVENTS = [
  {
    slug: "iran-metafo-2025",
    title: { fa: "حضور در نمایشگاه ایران متافو ۲۰۲۵", en: "Iran Metafo 2025", tr: "Iran Metafo 2025" },
    summary: {
      fa: "ذوچن در فهرست شرکت‌کنندگان ایران متافو ۲۰۲۵ قرار داشت و مقاطع آلیاژی خود را به نمایش گذاشت.",
      en: "Zouchan was listed among the participants of Iran Metafo 2025 and presented its alloy sections.",
      tr: "Zouchan, Iran Metafo 2025 katılımcıları arasında yer aldı ve alaşım kesitlerini tanıttı.",
    },
    location: "Tehran",
    cover: "exhibition/metafo-2025-stand",
  },
  {
    slug: "iran-metafo-2015",
    title: { fa: "حضور در نمایشگاه ایران متافو ۲۰۱۵", en: "Iran Metafo 2015", tr: "Iran Metafo 2015" },
    summary: {
      fa: "غرفه ذوچن در نمایشگاه صنایع فلزی؛ مذاکرات تجاری و معرفی مقاطع آلیاژی.",
      en: "The Zouchan booth at the metals exhibition: commercial meetings and presentation of alloy sections.",
      tr: "Metal fuarındaki Zouchan standı: ticari görüşmeler ve alaşım kesitlerinin tanıtımı.",
    },
    location: "Tehran",
    cover: "exhibition/metafo-2015-stand",
  },
];

const GALLERY_KEYS = [
  "infrastructure/foundry-hall-wide",
  "production/twin-stream-pour",
  "production/continuous-casting-operator",
  "production/cast-bar-rollers",
  "production/molten-bath",
  "production/ladle-pour",
  "products/brass-billets",
  "products/section-racks",
  "quality/control-panel",
  "infrastructure/off-gas-ducting",
];

async function main() {
  console.log("Seeding Zouchan Copper Industries…");

  const role = await seedRoles();
  const admin = await seedAdmin(role.id);

  // --- catalogue -----------------------------------------------------------
  const categoryIds = new Map<string, string>();
  for (const category of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { sortOrder: category.sort },
      create: { slug: category.slug, sortOrder: category.sort },
    });
    categoryIds.set(category.slug, row.id);

    for (const locale of ["fa", "en", "tr"] as const) {
      const name = category[locale];
      await prisma.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: row.id, locale } },
        update: { name },
        create: { categoryId: row.id, locale, name },
      });
    }
  }
  console.log(`  categories: ${CATEGORIES.length}`);

  for (const [index, product] of PRODUCTS.entries()) {
    const row = await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        categoryId: categoryIds.get(product.category) ?? null,
        alloyCode: product.alloyCode,
        heroImage: product.image,
        isFeatured: product.featured,
        sortOrder: index + 1,
        status: "published",
      },
      create: {
        slug: product.slug,
        categoryId: categoryIds.get(product.category) ?? null,
        alloyCode: product.alloyCode,
        heroImage: product.image,
        isFeatured: product.featured,
        sortOrder: index + 1,
        status: "published",
      },
    });

    for (const locale of ["fa", "en", "tr"] as const) {
      const payload = {
        name: product.name[locale],
        shortDescription: product.short[locale],
        description: product.description[locale],
        applications: product.applications[locale],
        status: "completed",
      };
      await prisma.productTranslation.upsert({
        where: { productId_locale: { productId: row.id, locale } },
        update: payload,
        create: { productId: row.id, locale, ...payload },
      });
    }
  }
  console.log(`  products: ${PRODUCTS.length} × 3 languages (specification tables intentionally empty until verified)`);

  // --- article categories --------------------------------------------------
  const articleCategories = [
    { slug: "metallurgy", fa: "متالورژی", en: "Metallurgy", tr: "Metalurji" },
    { slug: "technology", fa: "فناوری", en: "Technology", tr: "Teknoloji" },
    { slug: "quality", fa: "کیفیت", en: "Quality", tr: "Kalite" },
  ];
  const articleCategoryIds = new Map<string, string>();
  for (const category of articleCategories) {
    const row = await prisma.articleCategory.upsert({
      where: { slug: category.slug },
      update: {},
      create: { slug: category.slug },
    });
    articleCategoryIds.set(category.slug, row.id);
    for (const locale of ["fa", "en", "tr"] as const) {
      await prisma.articleCategoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: row.id, locale } },
        update: { name: category[locale], status: "completed" },
        create: { categoryId: row.id, locale, name: category[locale], status: "completed" },
      });
    }
  }

  // --- articles ------------------------------------------------------------
  for (const article of ARTICLES) {
    const row = await prisma.article.upsert({
      where: { slug: article.slug },
      update: {
        categoryId: articleCategoryIds.get(article.category) ?? null,
        coverImage: article.cover,
        status: "published",
        publishedAt: new Date("2026-01-15T09:00:00Z"),
        authorId: admin?.id ?? null,
      },
      create: {
        slug: article.slug,
        categoryId: articleCategoryIds.get(article.category) ?? null,
        coverImage: article.cover,
        status: "published",
        publishedAt: new Date("2026-01-15T09:00:00Z"),
        authorId: admin?.id ?? null,
      },
    });

    for (const locale of ["fa", "en", "tr"] as const) {
      const payload = {
        title: article[locale].title,
        excerpt: article[locale].excerpt,
        content: article[locale].content,
        seoTitle: article[locale].title,
        seoDescription: article[locale].excerpt,
        status: "completed",
      };
      await prisma.articleTranslation.upsert({
        where: { articleId_locale: { articleId: row.id, locale } },
        update: payload,
        create: { articleId: row.id, locale, ...payload },
      });
    }
  }
  console.log(`  articles: ${ARTICLES.length} × 3 languages`);

  // --- pages ---------------------------------------------------------------
  for (const [index, page] of PAGES.entries()) {
    const row = await prisma.page.upsert({
      where: { slug: page.slug },
      update: { isPublished: true, sortOrder: index + 1 },
      create: { slug: page.slug, isPublished: true, sortOrder: index + 1 },
    });
    for (const locale of ["fa", "en", "tr"] as const) {
      const payload = {
        title: page[locale].title,
        content: page[locale].content,
        seoTitle: page[locale].seo,
        seoDescription: page[locale].content.slice(0, 150),
        status: "completed",
      };
      await prisma.pageTranslation.upsert({
        where: { pageId_locale: { pageId: row.id, locale } },
        update: payload,
        create: { pageId: row.id, locale, ...payload },
      });
    }
  }
  console.log(`  pages: ${PAGES.length}`);

  // --- FAQ -----------------------------------------------------------------
  const faqCount = await prisma.faq.count();
  if (faqCount === 0) {
    for (const [index, faq] of FAQS.entries()) {
      await prisma.faq.create({
        data: {
          questionFa: faq.fa.q,
          questionEn: faq.en.q,
          questionTr: faq.tr.q,
          answerFa: faq.fa.a,
          answerEn: faq.en.a,
          answerTr: faq.tr.a,
          sortOrder: index + 1,
          isActive: true,
        },
      });
    }
  }
  console.log(`  faq: ${faqCount === 0 ? FAQS.length : "already populated"}`);

  // --- events --------------------------------------------------------------
  for (const event of EVENTS) {
    await prisma.event.upsert({
      where: { slug: event.slug },
      update: {
        titleFa: event.title.fa,
        titleEn: event.title.en,
        titleTr: event.title.tr,
        summaryFa: event.summary.fa,
        summaryEn: event.summary.en,
        summaryTr: event.summary.tr,
        location: event.location,
        coverImage: event.cover,
        isActive: true,
      },
      create: {
        slug: event.slug,
        titleFa: event.title.fa,
        titleEn: event.title.en,
        titleTr: event.title.tr,
        summaryFa: event.summary.fa,
        summaryEn: event.summary.en,
        summaryTr: event.summary.tr,
        location: event.location,
        coverImage: event.cover,
        isActive: true,
      },
    });
  }
  console.log(`  events: ${EVENTS.length}`);

  // --- media library (real company photography) ----------------------------
  const mediaIds = new Map<string, string>();
  for (const entry of Object.values(media)) {
    const largest = entry.sources.at(-1);
    if (!largest) continue;
    const existing = await prisma.media.findFirst({ where: { path: largest.path } });
    const row =
      existing ??
      (await prisma.media.create({
        data: {
          filename: `${entry.slug}.webp`,
          path: largest.path,
          category: entry.category,
          mime: "image/webp",
          size: largest.bytes,
          width: entry.width,
          height: entry.height,
          variants: JSON.stringify(entry.sources.map((source) => ({ width: source.width, path: source.path }))),
          altFa: entry.alt.fa,
          altEn: entry.alt.en,
          altTr: entry.alt.tr,
        },
      }));
    mediaIds.set(entry.key, row.id);
  }
  console.log(`  media: ${mediaIds.size} real plant photographs`);

  // --- gallery -------------------------------------------------------------
  const gallery = await prisma.gallery.upsert({
    where: { slug: "plant" },
    update: { titleFa: "گالری کارخانه", titleEn: "Plant gallery", titleTr: "Tesis galerisi" },
    create: { slug: "plant", titleFa: "گالری کارخانه", titleEn: "Plant gallery", titleTr: "Tesis galerisi" },
  });

  if ((await prisma.galleryItem.count({ where: { galleryId: gallery.id } })) === 0) {
    let sort = 0;
    for (const key of GALLERY_KEYS) {
      const mediaId = mediaIds.get(key);
      const entry = media[key];
      if (!mediaId || !entry) continue;
      sort += 1;
      await prisma.galleryItem.create({
        data: {
          galleryId: gallery.id,
          mediaId,
          captionFa: entry.caption.fa,
          captionEn: entry.caption.en,
          captionTr: entry.caption.tr,
          sortOrder: sort,
        },
      });
    }
    console.log(`  gallery: ${sort} curated images`);
  }

  const permissionCount = Object.keys(PERMISSIONS).length;
  console.log(
    `\nDone. ${permissionCount} permissions, ${ALL_PERMISSIONS.length} grantable, 4 roles. ` +
      `Administrator: ${admin ? admin.email : "not seeded — use /admin/setup"}.`
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
