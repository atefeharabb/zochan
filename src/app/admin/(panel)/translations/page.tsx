import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation, truncate } from "@/lib/utils";
import { locales, localeMeta } from "@/i18n/config";
import { translationCompleteness } from "@/server/status";

export const metadata: Metadata = { title: "Translations", robots: { index: false } };

type Row = {
  id: string;
  label: string;
  href: string;
  statuses: Record<string, string>;
};

function coverage(statuses: Record<string, string>): number {
  return translationCompleteness(locales.map((locale) => statuses[locale] ?? "missing"));
}

function CoverageBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full ${value === 100 ? "bg-emerald-500" : value >= 50 ? "bg-amber-400" : "bg-rose-500"}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-[10.5px] tabular-nums text-slate-400">{value}%</span>
    </div>
  );
}

function Table({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  return (
    <section className="rounded-panel border border-slate-200 bg-white">
      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</h2>
        <span className="text-[11px] text-slate-400">{rows.length} records</span>
      </header>
      {rows.length === 0 ? (
        <p className="p-8 text-center text-[12.5px] text-slate-400">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Record</th>
                {locales.map((locale) => (
                  <th key={locale}>{localeMeta[locale].short}</th>
                ))}
                <th>Coverage</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="max-w-[260px] truncate text-[12.5px] font-medium text-navy">{truncate(row.label, 60)}</td>
                  {locales.map((locale) => {
                    const status = row.statuses[locale] ?? "missing";
                    return (
                      <td key={locale}>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ring-1 ${
                            status === "completed"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : status === "needs_review"
                                ? "bg-amber-50 text-amber-700 ring-amber-200"
                                : status === "draft"
                                  ? "bg-slate-100 text-slate-600 ring-slate-200"
                                  : "bg-rose-50 text-rose-700 ring-rose-200"
                          }`}
                        >
                          {status.replace("_", " ")}
                        </span>
                      </td>
                    );
                  })}
                  <td>
                    <CoverageBar value={coverage(row.statuses)} />
                  </td>
                  <td className="text-end">
                    <Link href={row.href} className="text-[11.5px] font-semibold text-industrial-700 hover:text-copper-600">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default async function AdminTranslationsPage() {
  await requirePermission("translations.manage");

  const [products, articles, pages] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null },
      include: { translations: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.article.findMany({ where: { deletedAt: null }, include: { translations: true }, orderBy: { createdAt: "desc" } }),
    prisma.page.findMany({ include: { translations: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  function toRow<T extends { id: string; translations: { locale: string; status: string }[] }>(
    collection: T[],
    hrefBase: string,
    label: (item: T) => string
  ): Row[] {
    return collection.map((item) => ({
      id: item.id,
      label: label(item),
      href: `${hrefBase}/${item.id}`,
      statuses: Object.fromEntries(item.translations.map((translation) => [translation.locale, translation.status])),
    }));
  }

  const productRows = toRow(
    products,
    "/admin/products",
    (item) => pickTranslation(item.translations, "en")?.name || pickTranslation(item.translations, "fa")?.name || "Untitled product"
  );
  const articleRows = toRow(
    articles,
    "/admin/articles",
    (item) => pickTranslation(item.translations, "en")?.title || pickTranslation(item.translations, "fa")?.title || "Untitled article"
  );
  const pageRows = toRow(
    pages,
    "/admin/pages",
    (item) => pickTranslation(item.translations, "en")?.title || pickTranslation(item.translations, "fa")?.title || "Untitled page"
  );

  const all = [...productRows, ...articleRows, ...pageRows];
  const overall = all.length ? Math.round(all.reduce((sum, row) => sum + coverage(row.statuses), 0) / all.length) : 0;
  const missing = all.filter((row) => locales.some((locale) => (row.statuses[locale] ?? "missing") !== "completed")).length;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Governance</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Translations</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Strict locale rendering: an incomplete translation renders its own placeholder — never another language.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Overall coverage", value: `${overall}%` },
          { label: "Records with gaps", value: `${missing}` },
          { label: "Languages", value: `${locales.length}` },
        ].map((stat) => (
          <div key={stat.label} className="rounded-panel border border-slate-200 bg-white p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-navy">{stat.value}</p>
          </div>
        ))}
      </div>

      <Table title="Products" rows={productRows} empty="No products yet." />
      <Table title="Articles" rows={articleRows} empty="No articles yet." />
      <Table title="Pages" rows={pageRows} empty="No pages yet." />
    </div>
  );
}
