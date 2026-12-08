import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Save } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import { deleteFaqAction, saveFaqAction } from "@/app/admin/actions/content";
import { locales, localeMeta } from "@/i18n/config";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Pages", robots: { index: false } };

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("pages.manage");
  const { tab, saved, deleted, error } = await searchParams;
  const activeTab = tab === "faq" ? "faq" : "pages";

  const [pages, faqs] = await Promise.all([
    prisma.page.findMany({ include: { translations: true }, orderBy: { sortOrder: "asc" } }),
    prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Pages &amp; FAQ</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Legal pages and frequently asked questions, independently translated.
        </p>
      </header>

      <Banner ok message={saved ? "Saved." : deleted ? "Deleted." : undefined} />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <nav className="flex gap-1.5 border-b border-slate-200 pb-2">
        {[
          { key: "pages", label: `Pages (${pages.length})`, href: "/admin/pages" },
          { key: "faq", label: `FAQ (${faqs.length})`, href: "/admin/pages?tab=faq" },
        ].map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`rounded-lg px-3.5 py-2 text-[12.5px] font-medium ${
              activeTab === item.key ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {activeTab === "pages" ? (
        <>
          <div className="flex justify-end">
            <Link
              href="/admin/pages/new"
              className="inline-flex items-center gap-2 rounded-lg bg-copper-500 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-copper-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> New page
            </Link>
          </div>
          <div className="overflow-hidden rounded-panel border border-slate-200 bg-white">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Slug</th>
                  <th>Published</th>
                  <th>Translations</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((page) => (
                  <tr key={page.id}>
                    <td className="font-medium text-navy">{pickTranslation(page.translations, "en")?.title ?? page.slug}</td>
                    <td className="font-mono text-[11.5px] text-slate-500" dir="ltr">
                      {page.slug}
                    </td>
                    <td className="text-[12px]">{page.isPublished ? "Yes" : "No"}</td>
                    <td>
                      <div className="flex gap-1">
                        {locales.map((locale) => {
                          const translation = pickTranslation(page.translations, locale);
                          return (
                            <span
                              key={locale}
                              className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ring-1 ${
                                translation?.status === "completed"
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                  : "bg-rose-50 text-rose-700 ring-rose-200"
                              }`}
                            >
                              {locale}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="text-end">
                      <Link href={`/admin/pages/${page.id}`} className="text-[12px] font-semibold text-industrial-700 hover:text-copper-600">
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
                {pages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[12.5px] text-slate-400">
                      No pages yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <section className="rounded-panel border border-slate-200 bg-white p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Add question</h2>
            <form action={saveFaqAction} className="mt-4 grid gap-3 lg:grid-cols-2">
              {locales.map((locale) => (
                <div key={locale}>
                  <label className="admin-label">
                    Question ({localeMeta[locale].short})
                  </label>
                  <input
                    name={`question_${locale}`}
                    className="admin-input"
                    dir={localeMeta[locale].dir}
                    required={locale === "en"}
                  />
                </div>
              ))}
              {locales.map((locale) => (
                <div key={`a-${locale}`}>
                  <label className="admin-label">
                    Answer ({localeMeta[locale].short})
                  </label>
                  <textarea
                    name={`answer_${locale}`}
                    rows={3}
                    className="admin-input"
                    dir={localeMeta[locale].dir}
                    required={locale === "en"}
                  />
                </div>
              ))}
              <div className="flex items-end gap-3">
                <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
                  <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 rounded border-slate-300" />
                  Active
                </label>
                <input
                  name="sortOrder"
                  type="number"
                  defaultValue={faqs.length + 1}
                  className="admin-input max-w-[100px]"
                  aria-label="Sort order"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-[12.5px] font-semibold text-white"
                >
                  <Save className="h-4 w-4" aria-hidden="true" /> Save
                </button>
              </div>
            </form>
          </section>

          <section className="space-y-2">
            {faqs.map((faq) => (
              <details key={faq.id} className="rounded-panel border border-slate-200 bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3">
                  <span className="text-[13px] font-medium text-navy">{faq.questionEn}</span>
                  <span className="text-[10.5px] uppercase tracking-wider text-slate-400">
                    {faq.isActive ? "Active" : "Hidden"}
                  </span>
                </summary>
                <div className="border-t border-slate-100 p-5">
                  <form action={saveFaqAction} className="grid gap-3 lg:grid-cols-2">
                    <input type="hidden" name="id" value={faq.id} />
                    {locales.map((locale) => (
                      <div key={locale}>
                        <label className="admin-label">Question ({localeMeta[locale].short})</label>
                        <input
                          name={`question_${locale}`}
                          defaultValue={(faq as unknown as Record<string, string>)[`question${locale[0].toUpperCase()}${locale.slice(1)}`]}
                          className="admin-input"
                          dir={localeMeta[locale].dir}
                        />
                      </div>
                    ))}
                    {locales.map((locale) => (
                      <div key={`a-${locale}`}>
                        <label className="admin-label">Answer ({localeMeta[locale].short})</label>
                        <textarea
                          name={`answer_${locale}`}
                          defaultValue={(faq as unknown as Record<string, string>)[`answer${locale[0].toUpperCase()}${locale.slice(1)}`]}
                          rows={3}
                          className="admin-input"
                          dir={localeMeta[locale].dir}
                        />
                      </div>
                    ))}
                    <div className="flex items-end gap-3">
                      <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
                        <input type="checkbox" name="isActive" defaultChecked={faq.isActive} className="h-4 w-4 rounded border-slate-300" />
                        Active
                      </label>
                      <input
                        name="sortOrder"
                        type="number"
                        defaultValue={faq.sortOrder}
                        className="admin-input max-w-[100px]"
                        aria-label="Sort order"
                      />
                      <button type="submit" className="rounded-lg bg-navy px-3.5 py-2.5 text-[12px] font-semibold text-white">
                        Save
                      </button>
                    </div>
                  </form>
                  <form action={deleteFaqAction} className="mt-3">
                    <input type="hidden" name="id" value={faq.id} />
                    <DeleteButton label="Delete question" />
                  </form>
                </div>
              </details>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
