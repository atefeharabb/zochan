/**
 * Two builds share this config:
 *
 *  - the normal server build (default) — headers, image optimisation, server actions;
 *  - the GitHub Pages static export (ZOUCHAN_STATIC_EXPORT=1) — see
 *    scripts/export-static.mjs and docs/GITHUB.md. Static hosting cannot run
 *    headers(), image optimisation or server actions, so those are dropped there.
 */
const isStaticExport = process.env.ZOUCHAN_STATIC_EXPORT === "1";
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  ...(isStaticExport
    ? {
        output: "export",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        images: {
          formats: ["image/webp"],
          deviceSizes: [400, 640, 828, 1080, 1200, 1600, 1920],
          remotePatterns: [],
        },
        experimental: {
          serverActions: {
            bodySizeLimit: "8mb",
          },
        },
        async headers() {
          return [
            {
              source: "/:path*",
              headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "X-Frame-Options", value: "SAMEORIGIN" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "X-DNS-Prefetch-Control", value: "on" },
                {
                  key: "Permissions-Policy",
                  value: "camera=(), microphone=(), geolocation=(), payment=()",
                },
              ],
            },
            {
              source: "/uploads/:path*",
              headers: [{ key: "Content-Disposition", value: "inline" }],
            },
          ];
        },
      }),
};

export default nextConfig;
