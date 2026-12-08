import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { savePageAction } from "@/app/admin/actions/content";
import { LocaleTabs } from "@/components/admin/LocaleTabs";
import { locales, localeMeta, type Locale } from "@/i18n/config";
import { TRANSLATION_STATUSES, TRANSLATION_STATUS_LABELS } from "@/server/status";

export type PageFormData = {
  id?: string;
  slug: string;
  isPublished: boolean;
  translations: Record<Locale, { title: string; content: string; seoTitle: string; seoDescription: string; status: string }>;
};

export function emptyPage(): PageFormData {
  const empty = { title: "", content: "", seoTitle: "", seoDescription: "", status: "missing" };
  return {
    slug: "",
    isPublished: true,
    translations: { fa: { ...empty }, en: { ...empty }, tr: { ...empty } },
  };
}

export function PageForm({ page }: { page: PageFormData }) {
  return (
    <form action={savePageAction} className="space-y-5">
      <input type="hidden" name="id" value={page.id ?? ""} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/pages" className="inline-flex items-center gap-2 text-[12px] text-slate-500 hover:text-navy">
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          Back to pages
        </Link>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-800"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Save page
        </button>
      </div>

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="admin-label" htmlFor="slug">
              Slug
            </label>
            <input id="slug" name="slug" defaultValue={page.slug} className="admin-input" required dir="ltr" />
            <p className="mt-1 text-[10.5px] text-slate-400">Public URL: /fa/legal/&lt;slug&gt;</p>
          </div>
          <label className="flex items-end gap-2 pb-2.5 text-[12.5px] text-slate-600 sm:col-span-2">
            <input
              type="checkbox"
              name="isPublished"
              defaultChecked={page.isPublished}
              className="h-4 w-4 rounded border-slate-300"
            />
            Published
          </label>
        </div>
      </section>

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Localised content</h2>
        <p className="mt-1 text-[11.5px] text-slate-400">
          Markdown subset: <code>## heading</code>, <code>- list</code>, <code>**bold**</code>.
        </p>
        <div className="mt-4">
          <LocaleTabs
            panels={locales.map((locale) => ({
              locale,
              status: page.translations[locale].status,
              content: (
                <div className="mt-4 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="admin-label" htmlFor={`title_${locale}`}>
                        Title
                      </label>
                      <input
                        id={`title_${locale}`}
                        name={`title_${locale}`}
                        defaultValue={page.translations[locale].title}
                        className="admin-input"
                        dir={localeMeta[locale].dir}
                      />
                    </div>
                    <div>
                      <label className="admin-label" htmlFor={`status_${locale}`}>
                        Translation status
                      </label>
                      <select
                        id={`status_${locale}`}
                        name={`status_${locale}`}
                        defaultValue={page.translations[locale].status}
                        className="admin-input"
                      >
                        {TRANSLATION_STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {TRANSLATION_STATUS_LABELS[option]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="admin-label" htmlFor={`content_${locale}`}>
                      Content
                    </label>
                    <textarea
                      id={`content_${locale}`}
                      name={`content_${locale}`}
                      defaultValue={page.translations[locale].content}
                      rows={14}
                      className="admin-input font-mono text-[12.5px]"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="admin-label" htmlFor={`seoTitle_${locale}`}>
                        SEO title
                      </label>
                      <input
                        id={`seoTitle_${locale}`}
                        name={`seoTitle_${locale}`}
                        defaultValue={page.translations[locale].seoTitle}
                        className="admin-input"
                        dir={localeMeta[locale].dir}
                      />
                    </div>
                    <div>
                      <label className="admin-label" htmlFor={`seoDescription_${locale}`}>
                        Meta description
                      </label>
                      <input
                        id={`seoDescription_${locale}`}
                        name={`seoDescription_${locale}`}
                        defaultValue={page.translations[locale].seoDescription}
                        className="admin-input"
                        dir={localeMeta[locale].dir}
                      />
                    </div>
                  </div>
                </div>
              ),
            }))}
          />
        </div>
      </section>
    </form>
  );
}
