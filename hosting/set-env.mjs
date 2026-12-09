#!/usr/bin/env node
/**
 * Creates (or updates) the .env file for a host.
 *
 *   node hosting/set-env.mjs --site-url=https://zouchan.com
 *
 * - copies .env.example when .env does not exist;
 * - fills AUTH_SECRET with 48 random bytes when it is empty;
 * - writes NEXT_PUBLIC_SITE_URL / SITE_URL (default https://zouchan.com).
 * The secret value is never printed.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const envPath = join(root, ".env");
const examplePath = join(root, ".env.example");

const SITE_URL_FALLBACK = "https://zouchan.com";
const siteUrlArg = process.argv.find((arg) => arg.startsWith("--site-url="));
let siteUrl = siteUrlArg ? siteUrlArg.slice("--site-url=".length) : SITE_URL_FALLBACK;
siteUrl = siteUrl.replace(/\/+$/, "");

if (!existsSync(envPath)) {
  if (!existsSync(examplePath)) {
    console.error("Missing .env and .env.example — is this the project root?");
    process.exit(1);
  }
  writeFileSync(envPath, readFileSync(examplePath, "utf8"), "utf8");
  console.log("Created .env from .env.example");
}

let text = readFileSync(envPath, "utf8");
let changed = false;

const setValue = (key, value) => {
  const pattern = new RegExp(`^${key}=.*$`, "m");
  if (pattern.test(text)) {
    text = text.replace(pattern, `${key}="${value}"`);
  } else {
    text += `${text.endsWith("\n") ? "" : "\n"}${key}="${value}"\n`;
  }
  changed = true;
};

if (/^AUTH_SECRET=""?$/m.test(text) || !/^AUTH_SECRET=.+$/m.test(text)) {
  setValue("AUTH_SECRET", randomBytes(48).toString("base64url"));
  console.log("AUTH_SECRET: generated");
} else {
  console.log("AUTH_SECRET: already set, kept");
}

if (siteUrl) {
  if (!/^https?:\/\/[^/\s]+$/.test(siteUrl)) {
    console.error("--site-url must look like https://zouchan.com (no path, no trailing slash)");
    process.exit(1);
  }
  setValue("NEXT_PUBLIC_SITE_URL", siteUrl);
  setValue("SITE_URL", siteUrl);
  console.log(`Site URL: ${siteUrl}`);
}

if (changed) {
  writeFileSync(envPath, text, "utf8");
  console.log("Wrote .env");
}

const hasDb = /^DATABASE_URL=.+$/m.test(text);
if (!hasDb) console.log("WARNING: DATABASE_URL is empty — the app cannot start.");
