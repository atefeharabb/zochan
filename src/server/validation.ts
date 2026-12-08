import { z } from "zod";
import { locales } from "@/i18n/config";
import { QUOTE_STATUSES } from "@/server/status";

const localeEnum = z.enum(locales);
const consent = z
  .union([z.literal("on"), z.literal("true"), z.literal("1"), z.boolean()])
  .transform((value) => value === true || value === "on" || value === "true" || value === "1")
  .refine((value) => value === true, { message: "consent_required" });

export const quoteSchema = z.object({
  locale: localeEnum.default("en"),
  productId: z.string().max(64).optional().or(z.literal("")),
  productName: z.string().trim().min(1).max(200),
  alloyGrade: z.string().trim().max(120).optional().default(""),
  shape: z.string().trim().max(60).optional().default(""),
  diameter: z.string().trim().max(60).optional().default(""),
  length: z.string().trim().max(60).optional().default(""),
  quantity: z.string().trim().max(60).optional().default(""),
  unit: z.string().trim().max(20).optional().default(""),
  requirements: z.string().trim().max(4000).optional().default(""),
  fullName: z.string().trim().min(2).max(120),
  company: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(5).max(40),
  country: z.string().trim().min(2).max(80),
  consent,
});

export type QuoteInput = z.infer<typeof quoteSchema>;

export const contactSchema = z.object({
  locale: localeEnum.default("en"),
  type: z.enum(["contact", "cooperation", "agency", "career"]).default("contact"),
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160).optional().default(""),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(5000),
  consent,
});

export type ContactInput = z.infer<typeof contactSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(200),
  next: z.string().max(200).optional(),
});

export const passwordPolicy = z
  .string()
  .min(12, "password_too_short")
  .max(200)
  .refine((value) => /[a-z]/.test(value), "password_needs_lowercase")
  .refine((value) => /[A-Z]/.test(value), "password_needs_uppercase")
  .refine((value) => /[0-9]/.test(value), "password_needs_number")
  .refine((value) => /[^A-Za-z0-9]/.test(value), "password_needs_symbol");

export const translationStatus = z.enum(["completed", "draft", "needs_review", "missing"]);

export const productTranslationSchema = z.object({
  locale: localeEnum,
  name: z.string().trim().max(200).optional().default(""),
  shortDescription: z.string().trim().max(400).optional().default(""),
  description: z.string().trim().max(8000).optional().default(""),
  applications: z.string().trim().max(2000).optional().default(""),
  dimensions: z.string().trim().max(500).optional().default(""),
  standards: z.string().trim().max(500).optional().default(""),
  seoTitle: z.string().trim().max(200).optional().default(""),
  seoDescription: z.string().trim().max(400).optional().default(""),
  status: translationStatus.default("missing"),
});

export const productSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(90)
    .regex(/^[a-z0-9-]+$/, "invalid_slug"),
  categoryId: z.string().max(64).optional().or(z.literal("")),
  alloyCode: z.string().trim().max(80).optional().default(""),
  status: z.enum(["published", "draft", "archived"]).default("draft"),
  isFeatured: z.union([z.literal("on"), z.literal("true")]).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  heroImage: z.string().trim().max(300).optional().default(""),
  datasheetPath: z.string().trim().max(300).optional().default(""),
  translations: z.array(productTranslationSchema).length(3),
});

export const articleTranslationSchema = z.object({
  locale: localeEnum,
  title: z.string().trim().max(220).optional().default(""),
  excerpt: z.string().trim().max(400).optional().default(""),
  content: z.string().trim().max(60000).optional().default(""),
  tags: z.string().trim().max(400).optional().default(""),
  seoTitle: z.string().trim().max(200).optional().default(""),
  seoDescription: z.string().trim().max(400).optional().default(""),
  status: translationStatus.default("missing"),
});

export const articleSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "invalid_slug"),
  categoryId: z.string().max(64).optional().or(z.literal("")),
  coverImage: z.string().trim().max(300).optional().default(""),
  status: z.enum(["draft", "scheduled", "published", "archived"]).default("draft"),
  publishedAt: z.string().trim().max(40).optional().default(""),
  translations: z.array(articleTranslationSchema).length(3),
});

export const pageTranslationSchema = z.object({
  locale: localeEnum,
  title: z.string().trim().max(220).optional().default(""),
  content: z.string().trim().max(60000).optional().default(""),
  seoTitle: z.string().trim().max(200).optional().default(""),
  seoDescription: z.string().trim().max(400).optional().default(""),
  status: translationStatus.default("missing"),
});

export const pageSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "invalid_slug"),
  isPublished: z.union([z.literal("on"), z.literal("true")]).optional(),
  translations: z.array(pageTranslationSchema).length(3),
});

export const userSchema = z.object({
  email: z.string().trim().email().max(160),
  name: z.string().trim().min(2).max(120),
  roleId: z.string().min(1).max(64),
  isActive: z.union([z.literal("on"), z.literal("true")]).optional(),
  password: z.string().max(200).optional().default(""),
});

export const quoteStatusSchema = z.object({
  status: z.enum(QUOTE_STATUSES),
  note: z.string().trim().max(2000).optional().default(""),
  isInternal: z.union([z.literal("on"), z.literal("true")]).optional(),
});

export const settingGroupSchema = z.object({
  key: z.enum(["contact", "company", "stats", "features", "seo", "notifications"]),
  value: z.string().max(20000),
});

export function flattenIssues(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".") || "form";
    if (!out[path]) out[path] = issue.message;
  }
  return out;
}
