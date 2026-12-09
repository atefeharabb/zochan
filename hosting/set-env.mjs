#!/usr/bin/env node
/**
 * Creates (or updates) the .env file for a host.
 *
 *   node hosting/set-env.mjs --site-url=https://example.com
 *
 * - copies .env.example when .env does not exist;
 * - fills AUTH_SECRET with 48 random bytes when it is empty;
 * - writes NEXT_PUBLIC_SITE_URL / SITE_URL when --site-url is given.
 * The secret value is never printed.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const envPath = join(root, ".env");
const examplePath = join(root, ".env.example");

const siteUrlArg = process.argv.find((arg) => arg.startsWith("--site-url="));
let siteUrl = siteUrlArg ? siteUrlArg.slice("--site-url=".length) : "";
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
    console.error("--site-url must look like https://example.com (no path, no trailing slash)");
    process.exit(1);
  }
  setValue("NEXT_PUBLIC_SITE_URL", siteUrl);
  setValue("SITE_URL", siteUrl);
  console.log(`Site URL: ${siteUrl}`);
} else {
  console.log("Site URL: not changed (pass --site-url=https://example.com on a real host)");
}

if (changed) {
  writeFileSync(envPath, text, "utf8");
  console.log("Wrote .env");
}

const hasDb = /^DATABASE_URL=.+$/m.test(text);
if (!hasDb) console.log("WARNING: DATABASE_URL is empty — the app cannot start.");
