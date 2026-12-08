import type { Metadata } from "next";
import { Plus, Save } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { deleteCategoryAction, saveCategoryAction } from "@/app/admin/actions/catalogue";
import { pickTranslation } from "@/lib/utils";
import { locales, localeMeta } from "@/i18n/config";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Categories", robots: { index: false } };

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("categories.manage");
  const { saved, deleted, error } = await searchParams;

  const categories = await prisma.category.findMany({
    include: { translations: true, _count: { select: { products: true } } },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Catalogue</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Categories</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Each category carries independent Persian, English and Turkish names.
        </p>
      </header>

      <Banner ok message={saved ? "Category saved." : deleted ? "Category deleted." : undefined} />
      <Banner message={error ? `Could not save category: ${error}` : undefined} />

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          <Plus className="h-4 w-4" aria-hidden="true" /> New category
        </h2>
        <form action={saveCategoryAction} className="mt-4 grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label className="admin-label" htmlFor="new-slug">
              Slug
            </label>
            <input id="new-slug" name="slug" required className="admin-input" dir="ltr" placeholder="brass-alloys" />
          </div>
          {locales.map((locale) => (
            <div key={locale} className="lg:col-span-3">
              <label className="admin-label" htmlFor={`new-name-${locale}`}>
                Name ({localeMeta[locale].short})
              </label>
              <input
                id={`new-name-${locale}`}
                name={`name_${locale}`}
                className="admin-input"
                dir={localeMeta[locale].dir}
              />
            </div>
          ))}
          <div className="lg:col-span-2">
            <label className="admin-label" htmlFor="new-sort">
              Sort
            </label>
            <input id="new-sort" name="sortOrder" type="number" defaultValue={categories.length + 1} className="admin-input" />
          </div>
          <div className="flex items-end gap-3 lg:col-span-3">
            <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
              <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 rounded border-slate-300" />
              Active
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-navy-800"
            >
              <Save className="h-4 w-4" aria-hidden="true" /> Create
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-2">
        {categories.length === 0 ? (
          <p className="rounded-panel border border-dashed border-slate-300 bg-white p-8 text-center text-[13px] text-slate-400">
            No categories yet.
          </p>
        ) : (
          categories.map((category) => (
            <details key={category.id} className="group rounded-panel border border-slate-200 bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="text-[13.5px] font-medium text-navy">
                    {pickTranslation(category.translations, "en")?.name ?? category.slug}
                  </p>
                  <p className="font-mono text-[10.5px] text-slate-400" dir="ltr">
                    {category.slug} · {category._count.products} products
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 group-open:hidden">Edit</span>
              </summary>

              <div className="border-t border-slate-100 p-5">
                <form action={saveCategoryAction} className="grid gap-3 lg:grid-cols-12">
                  <input type="hidden" name="id" value={category.id} />
                  <div className="lg:col-span-3">
                    <label className="admin-label">Slug</label>
                    <input name="slug" defaultValue={category.slug} className="admin-input" dir="ltr" />
                  </div>
                  {locales.map((locale) => {
                    const translation = pickTranslation(category.translations, locale);
                    return (
                      <div key={locale} className="lg:col-span-3">
                        <label className="admin-label">{localeMeta[locale].nativeName}</label>
                        <input
                          name={`name_${locale}`}
                          defaultValue={translation?.name ?? ""}
                          className="admin-input"
                          dir={localeMeta[locale].dir}
                        />
                      </div>
                    );
                  })}
                  <div className="lg:col-span-3">
                    <label className="admin-label">Sort</label>
                    <input name="sortOrder" type="number" defaultValue={category.sortOrder} className="admin-input" />
                  </div>
                  <div className="flex items-end gap-3 lg:col-span-3">
                    <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
                      <input
                        type="checkbox"
                        name="isActive"
                        defaultChecked={category.isActive}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                      Active
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-navy px-3.5 py-2.5 text-[12px] font-semibold text-white"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save
                    </button>
                  </div>
                </form>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="id" value={category.id} />
                    <DeleteButton label="Delete category" />
                  </form>
                  <p className="mt-1.5 text-[10.5px] text-slate-400">
                    Products keep their records and become uncategorised.
                  </p>
                </div>
              </div>
            </details>
          ))
        )}
      </section>
    </div>
  );
}
