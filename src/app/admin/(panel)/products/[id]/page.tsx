import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { Banner } from "@/components/admin/AdminUI";
import { ProductForm, type ProductFormData } from "../ProductForm";

export const metadata: Metadata = { title: "Edit product", robots: { index: false } };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePermission("products.manage");
  const { id } = await params;
  const { error } = await searchParams;

  const product = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: { translations: true, specs: { orderBy: { sortOrder: "asc" } } },
  });
  if (!product) notFound();

  const categories = await prisma.category.findMany({ include: { translations: true }, orderBy: { sortOrder: "asc" } });
  const locales: Locale[] = ["fa", "en", "tr"];

  const formData: ProductFormData = {
    id: product.id,
    slug: product.slug,
    categoryId: product.categoryId ?? "",
    alloyCode: product.alloyCode ?? "",
    status: product.status,
    isFeatured: product.isFeatured,
    sortOrder: product.sortOrder,
    heroImage: product.heroImage ?? "",
    datasheetPath: product.datasheetPath ?? "",
    translations: Object.fromEntries(
      locales.map((locale) => {
        const translation = pickTranslation(product.translations, locale);
        return [
          locale,
          {
            name: translation?.name ?? "",
            shortDescription: translation?.shortDescription ?? "",
            description: translation?.description ?? "",
            applications: translation?.applications ?? "",
            dimensions: translation?.dimensions ?? "",
            standards: translation?.standards ?? "",
            seoTitle: translation?.seoTitle ?? "",
            seoDescription: translation?.seoDescription ?? "",
            status: translation?.status ?? "missing",
          },
        ];
      })
    ) as ProductFormData["translations"],
    specs: product.specs.map((spec) => ({
      group: spec.group,
      label: spec.label,
      symbol: spec.symbol ?? "",
      minValue: spec.minValue?.toString() ?? "",
      maxValue: spec.maxValue?.toString() ?? "",
      value: spec.value ?? "",
      unit: spec.unit ?? "",
    })),
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Catalogue</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy">
            {pickTranslation(product.translations, "en")?.name ?? product.slug}
          </h1>
        </div>
        <p className="max-w-sm truncate font-mono text-[10.5px] text-slate-400" dir="ltr">
          /products/{product.slug}
        </p>
      </header>
      <Banner message={error ? `Could not save: ${error}` : undefined} />
      <ProductForm
        product={formData}
        categories={categories.map((category) => ({
          id: category.id,
          label: pickTranslation(category.translations, "en")?.name ?? category.slug,
        }))}
      />
    </div>
  );
}
