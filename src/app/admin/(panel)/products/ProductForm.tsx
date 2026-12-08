import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { deleteProductAction, saveProductAction } from "@/app/admin/actions/catalogue";
import { LocaleTabs } from "@/components/admin/LocaleTabs";
import { DeleteButton, ImageSelect, SpecEditor, type SpecDraft } from "@/components/admin/AdminUI";
import { media } from "@/content/media";
import { locales, localeMeta, type Locale } from "@/i18n/config";
import { TRANSLATION_STATUSES, TRANSLATION_STATUS_LABELS } from "@/server/status";

export type ProductFormData = {
  id?: string;
  slug: string;
  categoryId: string;
  alloyCode: string;
  status: string;
  isFeatured: boolean;
  sortOrder: number;
  heroImage: string;
  datasheetPath: string;
  translations: Record<
    Locale,
    {
      name: string;
      shortDescription: string;
      description: string;
      applications: string;
      dimensions: string;
      standards: string;
      seoTitle: string;
      seoDescription: string;
      status: string;
    }
  >;
  specs: SpecDraft[];
};

const emptyTranslation = {
  name: "",
  shortDescription: "",
  description: "",
  applications: "",
  dimensions: "",
  standards: "",
  seoTitle: "",
  seoDescription: "",
  status: "missing",
};

export function blankProduct(): ProductFormData {
  return {
    slug: "",
    categoryId: "",
    alloyCode: "",
    status: "draft",
    isFeatured: false,
    sortOrder: 0,
    heroImage: "",
    datasheetPath: "",
    translations: {
      fa: { ...emptyTranslation },
      en: { ...emptyTranslation },
      tr: { ...emptyTranslation },
    },
    specs: [],
  };
}

export function ProductForm({
  product,
  categories,
}: {
  product: ProductFormData;
  categories: { id: string; label: string }[];
}) {
  const imageOptions = Object.values(media).map((entry) => ({
    value: entry.key,
    label: `${entry.category} / ${entry.slug}`,
    preview: entry.sources[entry.sources.length - 1]?.path,
  }));

  return (
    <div className="space-y-5">
      <form action={saveProductAction} className="space-y-5">
        <input type="hidden" name="id" value={product.id ?? ""} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/admin/products" className="inline-flex items-center gap-2 text-[12px] text-slate-500 hover:text-navy">
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            Back to products
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-800"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save product
          </button>
        </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="space-y-4 rounded-panel border border-slate-200 bg-white p-5 xl:col-span-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Catalogue record</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="slug">
                URL slug
              </label>
              <input id="slug" name="slug" defaultValue={product.slug} className="admin-input" required dir="ltr" />
              <p className="mt-1 text-[10.5px] text-slate-400">Lowercase letters, numbers and dashes.</p>
            </div>
            <div>
              <label className="admin-label" htmlFor="alloyCode">
                Alloy code / designation
              </label>
              <input id="alloyCode" name="alloyCode" defaultValue={product.alloyCode} className="admin-input" dir="ltr" />
            </div>
            <div>
              <label className="admin-label" htmlFor="categoryId">
                Category
              </label>
              <select id="categoryId" name="categoryId" defaultValue={product.categoryId} className="admin-input">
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
                Publication status
              </label>
              <select id="status" name="status" defaultValue={product.status} className="admin-input">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="sortOrder">
                Sort order
              </label>
              <input
                id="sortOrder"
                name="sortOrder"
                type="number"
                min={0}
                defaultValue={product.sortOrder}
                className="admin-input"
              />
            </div>
            <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2.5 text-[12.5px] text-slate-600">
              <input
                type="checkbox"
                name="isFeatured"
                defaultChecked={product.isFeatured}
                className="h-4 w-4 rounded border-slate-300 text-industrial-600"
              />
              Featured on homepage
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-panel border border-slate-200 bg-white p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Media &amp; files</h2>
          <ImageSelect
            name="heroImage"
            label="Hero image"
            defaultValue={product.heroImage}
            options={imageOptions}
            hint="Photographs are served as optimised WebP derivatives. Only real company imagery is listed."
          />
          <div>
            <label className="admin-label" htmlFor="datasheetPath">
              Datasheet path (PDF)
            </label>
            <input
              id="datasheetPath"
              name="datasheetPath"
              defaultValue={product.datasheetPath}
              className="admin-input"
              dir="ltr"
              placeholder="/uploads/documents/…"
            />
            <p className="mt-1 text-[10.5px] text-slate-400">
              Upload PDFs in the media library, then paste the path here. Leave empty if no datasheet is approved.
            </p>
          </div>
        </section>
      </div>

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Localised content</h2>
        <div className="mt-4">
          <LocaleTabs
            panels={locales.map((locale) => ({
              locale,
              status: product.translations[locale].status,
              content: (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="admin-label" htmlFor={`name_${locale}`}>
                      Product name
                    </label>
                    <input
                      id={`name_${locale}`}
                      name={`name_${locale}`}
                      defaultValue={product.translations[locale].name}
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
                      defaultValue={product.translations[locale].status}
                      className="admin-input"
                    >
                      {TRANSLATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {TRANSLATION_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="admin-label" htmlFor={`short_${locale}`}>
                      Short description (cards)
                    </label>
                    <input
                      id={`short_${locale}`}
                      name={`short_${locale}`}
                      defaultValue={product.translations[locale].shortDescription}
                      className="admin-input"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="admin-label" htmlFor={`description_${locale}`}>
                      Full description
                    </label>
                    <textarea
                      id={`description_${locale}`}
                      name={`description_${locale}`}
                      defaultValue={product.translations[locale].description}
                      rows={5}
                      className="admin-input"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                  <div>
                    <label className="admin-label" htmlFor={`applications_${locale}`}>
                      Applications
                    </label>
                    <textarea
                      id={`applications_${locale}`}
                      name={`applications_${locale}`}
                      defaultValue={product.translations[locale].applications}
                      rows={3}
                      className="admin-input"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                  <div>
                    <label className="admin-label" htmlFor={`dimensions_${locale}`}>
                      Available dimensions
                    </label>
                    <textarea
                      id={`dimensions_${locale}`}
                      name={`dimensions_${locale}`}
                      defaultValue={product.translations[locale].dimensions}
                      rows={3}
                      className="admin-input"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                  <div>
                    <label className="admin-label" htmlFor={`standards_${locale}`}>
                      Related standards
                    </label>
                    <input
                      id={`standards_${locale}`}
                      name={`standards_${locale}`}
                      defaultValue={product.translations[locale].standards}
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
                      defaultValue={product.translations[locale].seoTitle}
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
                      defaultValue={product.translations[locale].seoDescription}
                      rows={2}
                      className="admin-input"
                      dir={localeMeta[locale].dir}
                    />
                  </div>
                </div>
              ),
            }))}
          />
        </div>
      </section>

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          Technical specifications
        </h2>
        <p className="mt-1 text-[11.5px] text-slate-400">
          Only publish values confirmed by the technical department. Empty tables are hidden on the public product page.
        </p>
        <div className="mt-4">
          <SpecEditor name="specs" initial={product.specs} />
        </div>
      </section>

      </form>

      {product.id ? (
        <form action={deleteProductAction} className="rounded-panel border border-rose-200 bg-rose-50/50 p-5">
          <input type="hidden" name="id" value={product.id} />
          <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-rose-700">Danger zone</h2>
          <p className="mt-1 text-[11.5px] text-rose-700/80">
            Deleting is a soft delete: the record is archived and removed from the public catalogue.
          </p>
          <div className="mt-3">
            <DeleteButton label="Archive product" />
          </div>
        </form>
      ) : null}
    </div>
  );
}
