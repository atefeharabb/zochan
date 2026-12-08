import type { Metadata } from "next";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { addGalleryItemAction, moveGalleryItemAction, removeGalleryItemAction } from "@/app/admin/actions/media";
import { locales, localeMeta } from "@/i18n/config";
import { Banner } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Gallery", robots: { index: false } };

export default async function AdminGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("gallery.manage");
  const { saved, deleted, error } = await searchParams;

  const gallery = await prisma.gallery.findUnique({
    where: { slug: "plant" },
    include: {
      items: { include: { media: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  const media = await prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  const items = gallery?.items ?? [];

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Gallery</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Curate the public plant gallery from library images. Order is controlled with the arrows.
        </p>
      </header>

      <Banner ok message={saved ? "Image added." : deleted ? "Image removed." : undefined} />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add image
        </h2>
        <form action={addGalleryItemAction} className="mt-4 grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label className="admin-label" htmlFor="mediaId">
              Library image
            </label>
            <select id="mediaId" name="mediaId" className="admin-input" required>
              <option value="">Select an image…</option>
              {media.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.category} · {item.filename}
                </option>
              ))}
            </select>
          </div>
          {locales.map((locale) => (
            <div key={locale} className="lg:col-span-2">
              <label className="admin-label" htmlFor={`caption_${locale}`}>
                Caption ({localeMeta[locale].short})
              </label>
              <input
                id={`caption_${locale}`}
                name={`caption_${locale}`}
                className="admin-input"
                dir={localeMeta[locale].dir}
              />
            </div>
          ))}
          <div className="flex items-end lg:col-span-2">
            <button type="submit" className="w-full rounded-lg bg-navy px-4 py-2.5 text-[12.5px] font-semibold text-white">
              Add
            </button>
          </div>
        </form>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="overflow-hidden rounded-panel border border-slate-200 bg-white">
            <div className="h-36 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.media.path} alt={item.media.altEn ?? ""} className="h-full w-full object-cover" />
            </div>
            <div className="p-3">
              <p className="truncate text-[12px] font-medium text-navy">{item.captionEn ?? item.media.filename}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">
                {item.media.category} · position {item.sortOrder}
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                <form action={moveGalleryItemAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button
                    type="submit"
                    aria-label="Move up"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 text-slate-500 hover:border-navy hover:text-navy"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                </form>
                <form action={moveGalleryItemAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button
                    type="submit"
                    aria-label="Move down"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 text-slate-500 hover:border-navy hover:text-navy"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </form>
                <form action={removeGalleryItemAction} className="ms-auto">
                  <input type="hidden" name="id" value={item.id} />
                  <button
                    type="submit"
                    className="text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </form>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 ? (
          <p className="col-span-full rounded-panel border border-dashed border-slate-300 bg-white p-8 text-center text-[12.5px] text-slate-400">
            Gallery is empty. Add images above.
          </p>
        ) : null}
      </section>
    </div>
  );
}
