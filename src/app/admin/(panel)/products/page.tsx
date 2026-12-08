import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import { tryGetMedia } from "@/content/media";
import { TRANSLATION_STATUS_TONES, TRANSLATION_STATUS_LABELS, type TranslationStatus } from "@/server/status";
import { Banner } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Products", robots: { index: false } };

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("products.manage");
  const { q, saved, deleted, error } = await searchParams;
  const query = (q ?? "").trim();

  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      ...(query
        ? { OR: [{ slug: { contains: query } }, { translations: { some: { name: { contains: query } } } }] }
        : {}),
    },
    include: { translations: true, category: { include: { translations: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Catalogue</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy">Products</h1>
          <p className="mt-1 text-[12.5px] text-slate-500">Trilingual product records with technical specification tables.</p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-lg bg-copper-500 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-copper-600"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New product
        </Link>
      </header>

      <Banner ok message={saved ? "Product saved." : deleted ? "Product archived." : undefined} />
      <Banner message={error ? `Could not save: ${error}` : undefined} />

      <form className="flex gap-2" action="/admin/products">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search by name or slug…"
          className="admin-input max-w-xs"
          aria-label="Search products"
        />
        <button type="submit" className="rounded-lg border border-slate-300 px-3.5 py-2 text-[12.5px] font-medium text-slate-600 hover:border-navy hover:text-navy">
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-panel border border-slate-200 bg-white">
        {products.length === 0 ? (
          <p className="p-10 text-center text-[13px] text-slate-400">No products yet. Create the first record.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Slug</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Translations</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const en = pickTranslation(product.translations, "en");
                  const fa = pickTranslation(product.translations, "fa");
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              tryGetMedia(product.heroImage)?.sources[0]?.path ??
                              product.heroImage ??
                              "/favicon.svg"
                            }
                            alt=""
                            className="h-10 w-14 rounded border border-slate-200 object-cover"
                          />
                          <div>
                            <p className="font-medium text-navy">{en?.name ?? fa?.name ?? "Untitled"}</p>
                            <p className="text-[11px] text-slate-400">{product.alloyCode ?? "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="font-mono text-[11.5px] text-slate-500" dir="ltr">
                        {product.slug}
                      </td>
                      <td className="text-[12px] text-slate-500">
                        {pickTranslation(product.category?.translations, "en")?.name ?? "—"}
                      </td>
                      <td>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                          {product.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-1">
                          {(["fa", "en", "tr"] as const).map((locale) => {
                            const translation = pickTranslation(product.translations, locale);
                            const status = (translation?.status ?? "missing") as TranslationStatus;
                            return (
                              <span
                                key={locale}
                                title={`${locale.toUpperCase()}: ${TRANSLATION_STATUS_LABELS[status]}`}
                                className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ring-1 ${TRANSLATION_STATUS_TONES[status]}`}
                              >
                                {locale}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="text-end">
                        <Link href={`/admin/products/${product.id}`} className="text-[12px] font-semibold text-industrial-700 hover:text-copper-600">
                          Edit
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
