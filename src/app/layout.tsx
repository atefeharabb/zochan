import type { Metadata, Viewport } from "next";
import { Inter, Vazirmatn } from "next/font/google";
import { headers } from "next/headers";
import { localeMeta, resolveLocaleFromHeader } from "@/i18n/locale-header";
import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-fa",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-en",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * The static export (GitHub Pages) has no middleware and therefore no
 * x-zouchan-locale request header, so the document language is corrected from
 * the URL before first paint instead.
 */
const isStaticExport = process.env.ZOUCHAN_STATIC_EXPORT === "1";
const localeBootstrap = `(function(){try{var base=${JSON.stringify(
  (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "")
)};var p=window.location.pathname;if(base&&p.indexOf(base)===0)p=p.slice(base.length);var seg=p.split("/").filter(Boolean)[0]||"";var m={fa:["fa","rtl"],en:["en","ltr"],tr:["tr","ltr"]}[seg];if(m){document.documentElement.lang=m[0];document.documentElement.dir=m[1];}}catch(e){}})();`;

const skipLabel = isStaticExport
  ? "Skip to content · پرش به محتوا · İçeriğe geç"
  : null;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Zouchan Copper Industries | صنایع مس ذوچن",
    template: "%s | Zouchan Copper Industries",
  },
  description:
    "Zouchan Copper Industries — producer of brass, bronze and aluminium bronze copper alloy sections using horizontal continuous casting.",
  applicationName: "Zouchan Copper Industries",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/favicon.svg" }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
  colorScheme: "light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headerList = isStaticExport ? null : await headers();
  const locale = resolveLocaleFromHeader(headerList?.get("x-zouchan-locale"));
  const meta = localeMeta[locale];

  return (
    <html
      lang={meta.htmlLang}
      dir={meta.dir}
      className={`${vazirmatn.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        {isStaticExport ? (
          <script dangerouslySetInnerHTML={{ __html: localeBootstrap }} />
        ) : null}
      </head>
      <body className="min-h-screen bg-white">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {skipLabel ?? (locale === "fa" ? "پرش به محتوا" : locale === "tr" ? "İçeriğe geç" : "Skip to content")}
        </a>
        {children}
      </body>
    </html>
  );
}
