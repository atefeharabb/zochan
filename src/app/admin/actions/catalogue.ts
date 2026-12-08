"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorize } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { productSchema, flattenIssues } from "@/server/validation";
import { locales, type Locale } from "@/i18n/config";
import { slugify } from "@/lib/utils";

function parseNumber(value: string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

type SpecInput = {
  group?: string;
  label?: string;
  symbol?: string;
  minValue?: string;
  maxValue?: string;
  value?: string;
  unit?: string;
};

function parseSpecs(raw: FormDataEntryValue | null) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const rows = JSON.parse(raw) as SpecInput[];
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((row) => row && typeof row.label === "string" && row.label.trim())
      .slice(0, 60)
      .map((row, index) => ({
        group: row.group === "mechanical" ? "mechanical" : "chemical",
        label: String(row.label).trim().slice(0, 120),
        symbol: row.symbol ? String(row.symbol).trim().slice(0, 20) : null,
        minValue: parseNumber(row.minValue),
        maxValue: parseNumber(row.maxValue),
        value: row.value ? String(row.value).trim().slice(0, 60) : null,
        unit: row.unit ? String(row.unit).trim().slice(0, 20) : null,
        sortOrder: index,
      }));
  } catch {
    return [];
  }
}

function translationStatus(value: FormDataEntryValue | null, name: string, body: string): string {
  const explicit = String(value ?? "").trim();
  if (["completed", "draft", "needs_review", "missing"].includes(explicit)) {
    if (explicit === "completed" && (!name.trim() || !body.trim())) return "draft";
    return explicit;
  }
  if (!name.trim()) return "missing";
  if (!body.trim()) return "draft";
  return "completed";
}

export async function saveProductAction(formData: FormData): Promise<void> {
  const user = await authorize("products.manage");
  const id = String(formData.get("id") ?? "");
  const translations = locales.map((locale: Locale) => {
    const name = String(formData.get(`name_${locale}`) ?? "").trim();
    const description = String(formData.get(`description_${locale}`) ?? "").trim();
    return {
      locale,
      name,
      shortDescription: String(formData.get(`short_${locale}`) ?? "").trim(),
      description,
      applications: String(formData.get(`applications_${locale}`) ?? "").trim(),
      dimensions: String(formData.get(`dimensions_${locale}`) ?? "").trim(),
      standards: String(formData.get(`standards_${locale}`) ?? "").trim(),
      seoTitle: String(formData.get(`seoTitle_${locale}`) ?? "").trim(),
      seoDescription: String(formData.get(`seoDescription_${locale}`) ?? "").trim(),
      status: translationStatus(formData.get(`status_${locale}`), name, description || name),
    };
  });

  const payload = {
    slug: slugify(String(formData.get("slug") ?? "")),
    categoryId: String(formData.get("categoryId") ?? ""),
    alloyCode: String(formData.get("alloyCode") ?? ""),
    status: String(formData.get("status") ?? "draft"),
    isFeatured: formData.get("isFeatured") ? ("on" as const) : undefined,
    sortOrder: String(formData.get("sortOrder") ?? "0"),
    heroImage: String(formData.get("heroImage") ?? ""),
    datasheetPath: String(formData.get("datasheetPath") ?? ""),
    translations,
  };

  const parsed = productSchema.safeParse(payload);
  if (!parsed.success) {
    const issues = flattenIssues(parsed.error);
    const message = Object.values(issues)[0] ?? "invalid";
    redirect(`/admin/products/${id ? `${id}?` : "new?"}error=${encodeURIComponent(message)}`);
  }

  const data = parsed.data;
  const specs = parseSpecs(formData.get("specs"));
  const base = {
    slug: data.slug,
    categoryId: data.categoryId ? data.categoryId : null,
    alloyCode: data.alloyCode || null,
    status: data.status,
    isFeatured: Boolean(data.isFeatured),
    sortOrder: data.sortOrder,
    heroImage: data.heroImage || null,
    datasheetPath: data.datasheetPath || null,
  };

  try {
    const product = id
      ? await prisma.product.update({ where: { id }, data: base })
      : await prisma.product.create({ data: base });

    for (const translation of data.translations) {
      await prisma.productTranslation.upsert({
        where: { productId_locale: { productId: product.id, locale: translation.locale } },
        update: { ...translation },
        create: { productId: product.id, ...translation },
      });
    }

    await prisma.productSpec.deleteMany({ where: { productId: product.id } });
    if (specs.length) {
      await prisma.productSpec.createMany({ data: specs.map((spec) => ({ ...spec, productId: product.id })) });
    }

    await logAudit({
      userId: user.id,
      action: id ? "product_updated" : "product_created",
      entity: "product",
      entityId: product.id,
      meta: { slug: product.slug },
    });
  } catch (error) {
    console.error("[admin] product save failed", error);
    redirect(`/admin/products/${id || "new"}?error=database`);
  }

  revalidatePath("/", "layout");
  redirect("/admin/products?saved=1");
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const user = await authorize("products.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/products?error=missing");

  await prisma.product.update({ where: { id }, data: { deletedAt: new Date(), status: "archived" } });
  await logAudit({ userId: user.id, action: "product_deleted", entity: "product", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/products?deleted=1");
}

export async function saveCategoryAction(formData: FormData): Promise<void> {
  const user = await authorize("categories.manage");
  const id = String(formData.get("id") ?? "");
  const slug = slugify(String(formData.get("slug") ?? ""));
  if (!slug) redirect("/admin/categories?error=slug");

  const sortOrder = parseNumber(String(formData.get("sortOrder") ?? "0")) ?? 0;

  const translations = locales.map((locale: Locale) => ({
    locale,
    name: String(formData.get(`name_${locale}`) ?? "").trim(),
    description: String(formData.get(`description_${locale}`) ?? "").trim(),
  }));

  const category = id
    ? await prisma.category.update({
        where: { id },
        data: { slug, sortOrder, isActive: Boolean(formData.get("isActive")) },
      })
    : await prisma.category.create({
        data: { slug, sortOrder, isActive: Boolean(formData.get("isActive")) },
      });

  for (const translation of translations) {
    if (!translation.name) {
      await prisma.categoryTranslation.deleteMany({
        where: { categoryId: category.id, locale: translation.locale },
      });
      continue;
    }
    await prisma.categoryTranslation.upsert({
      where: { categoryId_locale: { categoryId: category.id, locale: translation.locale } },
      update: { name: translation.name, description: translation.description || null },
      create: {
        categoryId: category.id,
        locale: translation.locale,
        name: translation.name,
        description: translation.description || null,
      },
    });
  }

  await logAudit({ userId: user.id, action: id ? "category_updated" : "category_created", entity: "category", entityId: category.id });
  revalidatePath("/", "layout");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const user = await authorize("categories.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/categories?error=missing");

  await prisma.product.updateMany({ where: { categoryId: id }, data: { categoryId: null } });
  await prisma.category.delete({ where: { id } });
  await logAudit({ userId: user.id, action: "category_deleted", entity: "category", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/categories?deleted=1");
}
