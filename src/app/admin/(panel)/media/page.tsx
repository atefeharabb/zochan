import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { deleteMediaAction, updateMediaAction, uploadMediaAction } from "@/app/admin/actions/media";
import { locales, localeMeta } from "@/i18n/config";
import { formatBytes } from "@/lib/utils";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Media library", robots: { index: false } };

const CATEGORIES = [
  "production",
  "products",
  "infrastructure",
  "quality",
  "exhibition",
  "certificates",
  "general",
];

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("media.manage");
  const { saved, deleted, error } = await searchParams;

  const media = await prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 120 });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Media library</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Uploads are validated, re-encoded to WebP and limited to {formatBytes(10 * 1024 * 1024)}.
        </p>
      </header>

      <Banner ok message={saved ? "Media saved." : deleted ? "Media deleted." : undefined} />
      <Banner
        message={
          error
            ? `Upload failed: ${error.replace(/_/g, " ")}. Allowed: JPG, PNG, WebP and PDF under the size limit.`
            : undefined
        }
      />

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          <Upload className="h-4 w-4" aria-hidden="true" /> Upload file
        </h2>
        <form action={uploadMediaAction} className="mt-4 grid gap-3 lg:grid-cols-12" encType="multipart/form-data">
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="media-file">
              File
            </label>
            <input
              id="media-file"
              name="file"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              required
              className="admin-input file:me-3 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-[11px]"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="admin-label" htmlFor="media-category">
              Category
            </label>
            <select id="media-category" name="category" className="admin-input" defaultValue="general">
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          {locales.map((locale) => (
            <div key={locale} className="lg:col-span-2">
              <label className="admin-label" htmlFor={`alt-${locale}`}>
                Alt ({localeMeta[locale].short})
              </label>
              <input
                id={`alt-${locale}`}
                name={`alt_${locale}`}
                className="admin-input"
                dir={localeMeta[locale].dir}
              />
            </div>
          ))}
          <div className="flex items-end lg:col-span-12">
            <button
              type="submit"
              className="rounded-lg bg-navy px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-navy-800"
            >
              Upload
            </button>
          </div>
        </form>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {media.map((item) => (
          <details key={item.id} className="overflow-hidden rounded-panel border border-slate-200 bg-white">
            <summary className="cursor-pointer list-none">
              <div className="relative h-36 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.path} alt={item.altEn ?? ""} className="h-full w-full object-cover" />
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-navy">{item.filename}</p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    {item.category} · {formatBytes(item.size)}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400">Edit</span>
              </div>
            </summary>

            <div className="border-t border-slate-100 p-3">
              <form action={updateMediaAction} className="space-y-2">
                <input type="hidden" name="id" value={item.id} />
                <select name="category" defaultValue={item.category} className="admin-input">
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <input name="alt_fa" defaultValue={item.altFa ?? ""} placeholder="Alt فارسی" dir="rtl" className="admin-input" />
                <input name="alt_en" defaultValue={item.altEn ?? ""} placeholder="Alt English" className="admin-input" />
                <input name="alt_tr" defaultValue={item.altTr ?? ""} placeholder="Alt Türkçe" className="admin-input" />
                <button type="submit" className="w-full rounded-lg bg-navy py-2 text-[11.5px] font-semibold text-white">
                  Save metadata
                </button>
              </form>

              <form action={deleteMediaAction} className="mt-2">
                <input type="hidden" name="id" value={item.id} />
                <DeleteButton label="Delete file" />
              </form>
            </div>
          </details>
        ))}
        {media.length === 0 ? (
          <p className="col-span-full rounded-panel border border-dashed border-slate-300 bg-white p-8 text-center text-[12.5px] text-slate-400">
            No uploads yet. Seed the library with <code>npm run db:seed</code> or upload files above.
          </p>
        ) : null}
      </section>
    </div>
  );
}
