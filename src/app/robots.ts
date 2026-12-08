import type { MetadataRoute } from "next";
import { absolute, siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/", "/uploads/", "/fa/settings", "/en/settings", "/tr/settings"],
      },
    ],
    sitemap: absolute("/sitemap.xml"),
    host: base,
  };
}
