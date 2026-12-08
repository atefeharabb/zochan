import "server-only";
import { headers } from "next/headers";

type Bucket = { hits: number[]; blockedUntil?: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Sliding-window limiter. Adequate for a single Node instance; swap for a
 * shared store (Redis/Upstash) when running several instances.
 */
export function rateLimit(key: string, limit = 10, windowMs = 60_000): RateLimitResult {
  const now = Date.now();
  if (buckets.size > MAX_BUCKETS) buckets.clear();

  const bucket = buckets.get(key) ?? { hits: [] };
  if (bucket.blockedUntil && bucket.blockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((bucket.blockedUntil - now) / 1000),
    };
  }
  bucket.hits = bucket.hits.filter((time) => now - time < windowMs);
  if (bucket.hits.length >= limit) {
    bucket.blockedUntil = now + windowMs;
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }
  bucket.hits.push(now);
  delete bucket.blockedUntil;
  buckets.set(key, bucket);
  return { allowed: true, remaining: limit - bucket.hits.length, retryAfterSeconds: 0 };
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0] : h.get("x-real-ip"))?.trim() || "unknown";
}

/**
 * Rejects cross-site form posts. Same-origin browser requests always carry an
 * Origin header for POST; server-to-server requests without Origin are rejected
 * for state-changing routes to avoid CSRF.
 */
export async function isSameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function sanitizeText(value: string, max = 5000): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);
}

/** Strip anything that looks like markup from single-line fields. */
export function sanitizeLine(value: string, max = 300): string {
  return sanitizeText(value, max).replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
}

/** Minimal, safe markdown subset for CMS content (paragraphs, bold, lists). */
export function renderRichText(markdown: string): string {
  const escaped = markdown
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const blocks = escaped.split(/\n{2,}/);
  return blocks
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (/^[-•]\s+/m.test(trimmed) && trimmed.split("\n").every((line) => /^[-•]\s+/.test(line.trim()))) {
        const items = trimmed
          .split("\n")
          .map((line) => `<li>${inline(line.replace(/^[-•]\s+/, ""))}</li>`)
          .join("");
        return `<ul>${items}</ul>`;
      }
      if (/^###\s+/.test(trimmed)) return `<h3>${inline(trimmed.replace(/^###\s+/, ""))}</h3>`;
      if (/^##\s+/.test(trimmed)) return `<h2>${inline(trimmed.replace(/^##\s+/, ""))}</h2>`;
      return `<p>${inline(trimmed).replace(/\n/g, "<br />")}</p>`;
    })
    .join("");
}

function inline(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Unique, human-friendly tracking code, e.g. ZC-7K4M-9QP2. */
export function generateTrackingCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (count: number) =>
    Array.from({ length: count }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `ZC-${pick(4)}-${pick(4)}`;
}
