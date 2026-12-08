import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, LANGUAGE_COOKIE } from "@/i18n/config";

const LOCALE_HEADER = "x-zouchan-locale";

const RESERVED_PREFIXES = [
  "/_next",
  "/api",
  "/admin",
  "/media",
  "/uploads",
  "/favicon",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  "/og",
];

function withLocaleHeader(response: NextResponse, locale: string): NextResponse {
  response.headers.set(LOCALE_HEADER, locale);
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const cookieLocale = request.cookies.get(LANGUAGE_COOKIE)?.value;
  const preference = isLocale(cookieLocale) ? cookieLocale : null;

  const firstSegment = pathname.split("/")[1] ?? "";

  if (isLocale(firstSegment)) {
    return withLocaleHeader(NextResponse.next(), firstSegment);
  }

  if (RESERVED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    if (pathname.startsWith("/admin")) {
      const hasSession = request.cookies.get("zc_session")?.value;
      if (!hasSession && !pathname.startsWith("/admin/login") && !pathname.startsWith("/admin/setup")) {
        const url = request.nextUrl.clone();
        url.pathname = "/admin/login";
        url.search = "";
        return withLocaleHeader(NextResponse.redirect(url), preference ?? defaultLocale);
      }
    }
    return withLocaleHeader(NextResponse.next(), preference ?? defaultLocale);
  }

  // First entry: keep the language gateway at "/" unless a preference exists.
  if (pathname === "/") {
    if (preference) {
      const url = request.nextUrl.clone();
      url.pathname = `/${preference}`;
      return withLocaleHeader(NextResponse.redirect(url), preference);
    }
    return withLocaleHeader(NextResponse.next(), defaultLocale);
  }

  // Static assets and stray files pass through untouched.
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) {
    return withLocaleHeader(NextResponse.next(), preference ?? defaultLocale);
  }

  // Unprefixed deep links resolve into the visitor's language.
  const url = request.nextUrl.clone();
  url.pathname = `/${preference ?? defaultLocale}${pathname}`;
  url.search = search;
  return withLocaleHeader(NextResponse.redirect(url), preference ?? defaultLocale);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
