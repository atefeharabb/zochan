/**
 * Where the forms send their data.
 *
 * - Node.js hosting (default): the Next.js API routes at /api/contact and /api/quote.
 * - Plain cPanel hosting (NEXT_PUBLIC_BACKEND=php): api.php, which writes to SQLite.
 */
const BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
const PHP_BACKEND = process.env.NEXT_PUBLIC_BACKEND === "php";

export function contactEndpoint(): string {
  return PHP_BACKEND ? `${BASE}/api.php?action=contact` : `${BASE}/api/contact`;
}

export function quoteEndpoint(): string {
  return PHP_BACKEND ? `${BASE}/api.php?action=quote` : `${BASE}/api/quote`;
}
