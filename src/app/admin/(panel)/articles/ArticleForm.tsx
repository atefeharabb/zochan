import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { saveArticleAction } from "@/app/admin/actions/content";
import { LocaleTabs } from "@/components/admin/LocaleTabs";
import { ImageSelect, type SpecDraft } from "@/components/admin/AdminUI";
import { media } from "@/content/media";
import { locales, localeMeta, type Locale } from "@/i18n/config";
import { TRANSLATION_STATUSES, TRANSLATION_STATUS_LABELS } from "@/server/status";

export type ArticleFormData = {
  id?: string;
  slug: string;
  categoryId: string;
  coverImage: string;
  status: string;
  publishedAt: string;
  translations: Record<
    Locale,
    { title: string; excerpt: string; content: string; tags: string; seoTitle: string; seoDescription: string; status: string }
  >;
};

export function emptyArticle(): ArticleFormData {
  const empty = { title: "", excerpt: "", content: "", tags: "", seoTitle: "", seoDescription: "", status: "missing" };
  return {
    slug: "",
    categoryId: "",
    coverImage: "",
    status: "draft",
    publishedAt: "",
    translations: { fa: { ...empty }, en: { ...empty }, tr: { ...empty } },
  };
}

export function ArticleForm({
  article,
  categories,
}: {
  article: ArticleFormData;
  categories: { id: string; label: string }[];
}) {
  const imageOptions = Object.values(media).map((entry) => ({
    value: entry.key,
    label: `${entry.category} / ${entry.slug}`,
    preview: entry.sources[entry.sources.length - 1]?.path,
  }));

  return (
    <form action={saveArticleAction} className="space-y-5">
      <input type="hidden" name="id" value={article.id ?? ""} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/articles" className="inline-flex items-center gap-2 text-[12px] text-slate-500 hover:text-navy">
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          Back to articles
        </Link>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-800"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Save article
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="space-y-4 rounded-panel border border-slate-200 bg-white p-5 xl:col-span-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Publishing</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="slug">
                URL slug
              </label>
              <input id="slug" name="slug" defaultValue={article.slug} className="admin-input" required dir="ltr" />
            </div>
            <div>
              <label className="admin-label" htmlFor="categoryId">
                Category
              </label>
              <select id="categoryId" name="categoryId" defaultValue={article.categoryId} className="admin-input">
                <option value="">— none —</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="status">
                Status
              </label>
              <select id="status" name="status" defaultValue={article.status} className="admin-input">
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
              <p className="mt-1 text-[10.5px] text-slate-400">Scheduled articles appear once the date passes.</p>
            </div>
            <div>
              <label className="admin-label" htmlFor="publishedAt">
                Publish date
              </label>
              <input
                id="publishedAt"
                name="publishedAt"
                type="datetime-local"
                defaultValue={article.publishedAt}
                className="admin-input"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Cover</h2>
          <ImageSelect
            name="coverImage"
            label="Cover image"
            defaultValue={article.coverImage}
            options={imageOptions}
            hint="Only real company photography is listed."
          />
        </section>
      </div>

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Localised article content</h2>
        <p className="mt-1 text-[11.5px] text-slate-400">
          Markdown subset supported: <code>## heading</code>, <code>- list</code>, <code>**bold**</code>, paragraphs.
        </p>
        <div className="mt-4">
          <LocaleTabs
            panels={locales.map((locale) => ({
              locale,
              status: article.translations[locale].status,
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
                        defaultValue={article.translations[locale].title}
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
                        defaultValue={article.translations[locale].status}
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
                    <label className="admin-label" htmlFor={`excerpt_${locale}`}>
                      Excerpt
                    </label>
                    <textarea
                      id={`excerpt_${locale}`}
                      name={`excerpt_${locale}`}
                      defaultValue={article.translations[locale].excerpt}
                      rows={2}
                      className="admin-input"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                  <div>
                    <label className="admin-label" htmlFor={`content_${locale}`}>
                      Body
                    </label>
                    <textarea
                      id={`content_${locale}`}
                      name={`content_${locale}`}
                      defaultValue={article.translations[locale].content}
                      rows={12}
                      className="admin-input font-mono text-[12.5px]"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="admin-label" htmlFor={`tags_${locale}`}>
                        Tags (comma separated)
                      </label>
                      <input
                        id={`tags_${locale}`}
                        name={`tags_${locale}`}
                        defaultValue={article.translations[locale].tags}
                        className="admin-input"
                        dir={localeMeta[locale].dir}
                      />
                    </div>
                    <div>
                      <label className="admin-label" htmlFor={`seoTitle_${locale}`}>
                        SEO title
                      </label>
                      <input
                        id={`seoTitle_${locale}`}
                        name={`seoTitle_${locale}`}
                        defaultValue={article.translations[locale].seoTitle}
                        className="admin-input"
                        dir={localeMeta[locale].dir}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="admin-label" htmlFor={`seoDescription_${locale}`}>
                        Meta description
                      </label>
                      <textarea
                        id={`seoDescription_${locale}`}
                        name={`seoDescription_${locale}`}
                        defaultValue={article.translations[locale].seoDescription}
                        rows={2}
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

export type { SpecDraft };
