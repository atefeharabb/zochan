import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import { saveArticleCategoryAction } from "@/app/admin/actions/content";
import { formatDate, locales, localeMeta } from "@/i18n/config";
import { Banner } from "@/components/admin/AdminUI";
import { TRANSLATION_STATUS_LABELS, TRANSLATION_STATUS_TONES, type TranslationStatus } from "@/server/status";

export const metadata: Metadata = { title: "Articles", robots: { index: false } };

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("articles.manage");
  const { saved, deleted, error } = await searchParams;

  const [articles, categories] = await Promise.all([
    prisma.article.findMany({
      where: { deletedAt: null },
      include: { translations: true, category: { include: { translations: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.articleCategory.findMany({ include: { translations: true } }),
  ]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy">Articles</h1>
          <p className="mt-1 text-[12.5px] text-slate-500">
            Draft, schedule and publish technical notes in three languages.
          </p>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 rounded-lg bg-copper-500 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-copper-600"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New article
        </Link>
      </header>

      <Banner ok message={saved ? "Article saved." : deleted ? "Article archived." : undefined} />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <div className="overflow-hidden rounded-panel border border-slate-200 bg-white">
        {articles.length === 0 ? (
          <p className="p-10 text-center text-[13px] text-slate-400">No articles yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Languages</th>
                  <th>Publish date</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((article) => {
                  const en = pickTranslation(article.translations, "en");
                  return (
                    <tr key={article.id}>
                      <td className="max-w-[280px]">
                        <p className="truncate font-medium text-navy">{en?.title ?? "Untitled"}</p>
                        <p className="font-mono text-[10.5px] text-slate-400" dir="ltr">
                          {article.slug}
                        </p>
                      </td>
                      <td className="text-[12px] text-slate-500">
                        {pickTranslation(article.category?.translations, "en")?.name ?? "—"}
                      </td>
                      <td>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                          {article.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-1">
                          {locales.map((locale) => {
                            const translation = pickTranslation(article.translations, locale);
                            const state = (translation?.status ?? "missing") as TranslationStatus;
                            return (
                              <span
                                key={locale}
                                title={`${localeMeta[locale].nativeName}: ${TRANSLATION_STATUS_LABELS[state]}`}
                                className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ring-1 ${TRANSLATION_STATUS_TONES[state]}`}
                              >
                                {locale}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[11.5px] text-slate-400">
                        {article.publishedAt ? formatDate(article.publishedAt, "en") : "—"}
                      </td>
                      <td className="text-end">
                        <Link href={`/admin/articles/${article.id}`} className="text-[12px] font-semibold text-industrial-700 hover:text-copper-600">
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

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Article categories</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {categories.length ? (
            categories.map((category) => (
              <span key={category.id} className="chip">
                {pickTranslation(category.translations, "en")?.name ?? category.slug}
              </span>
            ))
          ) : (
            <span className="text-[12px] text-slate-400">No categories yet.</span>
          )}
        </div>

        <form action={saveArticleCategoryAction} className="mt-4 grid gap-3 sm:grid-cols-5">
          <input name="slug" placeholder="slug" required className="admin-input" dir="ltr" aria-label="Category slug" />
          <input name="name_en" placeholder="English name" required className="admin-input" aria-label="English name" />
          <input name="name_fa" placeholder="نام فارسی" className="admin-input" dir="rtl" aria-label="Persian name" />
          <input name="name_tr" placeholder="Türkçe ad" className="admin-input" aria-label="Turkish name" />
          <button
            type="submit"
            className="rounded-lg bg-navy px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-navy-800"
          >
            Add category
          </button>
        </form>
      </section>
    </div>
  );
}
