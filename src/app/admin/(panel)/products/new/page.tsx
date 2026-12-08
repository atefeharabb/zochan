import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import { Banner } from "@/components/admin/AdminUI";
import { ProductForm, blankProduct } from "../ProductForm";

export const metadata: Metadata = { title: "New product", robots: { index: false } };

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePermission("products.manage");
  const { error } = await searchParams;

  const categories = await prisma.category.findMany({ include: { translations: true }, orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Catalogue</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">New product</h1>
      </header>
      <Banner message={error ? `Could not save: ${error}` : undefined} />
      <ProductForm
        product={blankProduct()}
        categories={categories.map((category) => ({
          id: category.id,
          label: pickTranslation(category.translations, "en")?.name ?? category.slug,
        }))}
      />
    </div>
  );
}
