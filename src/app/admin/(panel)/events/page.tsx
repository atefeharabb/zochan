import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { deleteEventAction, saveEventAction } from "@/app/admin/actions/events";
import { formatDate, locales, localeMeta } from "@/i18n/config";
import { media } from "@/content/media";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Exhibitions", robots: { index: false } };

function dateInput(date: Date | null): string {
  if (!date) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("pages.manage");
  const { saved, deleted, error } = await searchParams;

  const events = await prisma.event.findMany({ orderBy: [{ startDate: "desc" }, { createdAt: "desc" }] });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Exhibitions &amp; events</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Published on the exhibitions page. Only list participation the company has confirmed.
        </p>
      </header>

      <Banner ok message={saved ? "Event saved." : deleted ? "Event deleted." : undefined} />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <details className="rounded-panel border border-slate-200 bg-white">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          <Plus className="h-4 w-4" aria-hidden="true" /> New event
        </summary>
        <form action={saveEventAction} className="grid gap-3 border-t border-slate-100 p-5 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label className="admin-label">Slug</label>
            <input name="slug" required className="admin-input" dir="ltr" placeholder="iran-metafo-2027" />
          </div>
          <div className="lg:col-span-3">
            <label className="admin-label">Title (EN)</label>
            <input name="title_en" required className="admin-input" />
          </div>
          <div className="lg:col-span-3">
            <label className="admin-label">Title (FA)</label>
            <input name="title_fa" className="admin-input" dir="rtl" />
          </div>
          <div className="lg:col-span-3">
            <label className="admin-label">Title (TR)</label>
            <input name="title_tr" className="admin-input" />
          </div>
          <div className="lg:col-span-3">
            <label className="admin-label">Location</label>
            <input name="location" className="admin-input" />
          </div>
          <div className="lg:col-span-2">
            <label className="admin-label">Start</label>
            <input type="date" name="startDate" className="admin-input" />
          </div>
          <div className="lg:col-span-2">
            <label className="admin-label">End</label>
            <input type="date" name="endDate" className="admin-input" />
          </div>
          <div className="lg:col-span-5">
            <label className="admin-label">Cover image</label>
            <select name="coverImage" className="admin-input">
              <option value="">— none —</option>
              {Object.values(media).map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.key}
                </option>
              ))}
            </select>
          </div>
          {locales.map((locale) => (
            <div key={locale} className="lg:col-span-4">
              <label className="admin-label">Summary ({localeMeta[locale].short})</label>
              <textarea name={`summary_${locale}`} rows={2} className="admin-input" dir={localeMeta[locale].dir} />
            </div>
          ))}
          <div className="flex items-end gap-4 lg:col-span-12">
            <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
              <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 rounded border-slate-300" />
              Visible
            </label>
            <button type="submit" className="rounded-lg bg-navy px-4 py-2.5 text-[12.5px] font-semibold text-white">
              Create event
            </button>
          </div>
        </form>
      </details>

      <section className="space-y-2">
        {events.length === 0 ? (
          <p className="rounded-panel border border-dashed border-slate-300 bg-white p-8 text-center text-[12.5px] text-slate-400">
            No events yet.
          </p>
        ) : (
          events.map((event) => (
            <details key={event.id} className="rounded-panel border border-slate-200 bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="text-[13px] font-medium text-navy">{event.titleEn}</p>
                  <p className="text-[11px] text-slate-400">
                    {event.location ?? "—"}
                    {event.startDate ? ` · ${formatDate(event.startDate, "en")}` : ""}
                  </p>
                </div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">{event.isActive ? "Visible" : "Hidden"}</span>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <form action={saveEventAction} className="grid gap-3 lg:grid-cols-12">
                  <input type="hidden" name="id" value={event.id} />
                  <div className="lg:col-span-3">
                    <label className="admin-label">Slug</label>
                    <input name="slug" defaultValue={event.slug} className="admin-input" dir="ltr" />
                  </div>
                  <div className="lg:col-span-3">
                    <label className="admin-label">Title (EN)</label>
                    <input name="title_en" defaultValue={event.titleEn} className="admin-input" />
                  </div>
                  <div className="lg:col-span-3">
                    <label className="admin-label">Title (FA)</label>
                    <input name="title_fa" defaultValue={event.titleFa} className="admin-input" dir="rtl" />
                  </div>
                  <div className="lg:col-span-3">
                    <label className="admin-label">Title (TR)</label>
                    <input name="title_tr" defaultValue={event.titleTr} className="admin-input" />
                  </div>
                  <div className="lg:col-span-4">
                    <label className="admin-label">Location</label>
                    <input name="location" defaultValue={event.location ?? ""} className="admin-input" />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="admin-label">Start</label>
                    <input type="date" name="startDate" defaultValue={dateInput(event.startDate)} className="admin-input" />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="admin-label">End</label>
                    <input type="date" name="endDate" defaultValue={dateInput(event.endDate)} className="admin-input" />
                  </div>
                  <div className="lg:col-span-4">
                    <label className="admin-label">Cover image</label>
                    <select name="coverImage" defaultValue={event.coverImage ?? ""} className="admin-input">
                      <option value="">— none —</option>
                      {Object.values(media).map((entry) => (
                        <option key={entry.key} value={entry.key}>
                          {entry.key}
                        </option>
                      ))}
                    </select>
                  </div>
                  {locales.map((locale) => (
                    <div key={locale} className="lg:col-span-4">
                      <label className="admin-label">Summary ({localeMeta[locale].short})</label>
                      <textarea
                        name={`summary_${locale}`}
                        defaultValue={
                          (event as unknown as Record<string, string | null>)[`summary${locale[0].toUpperCase()}${locale.slice(1)}`] ?? ""
                        }
                        rows={2}
                        className="admin-input"
                        dir={localeMeta[locale].dir}
                      />
                    </div>
                  ))}
                  <div className="lg:col-span-8">
                    <label className="admin-label">External URL</label>
                    <input name="externalUrl" defaultValue={event.externalUrl ?? ""} className="admin-input" dir="ltr" />
                  </div>
                  <div className="flex items-end gap-4 lg:col-span-4">
                    <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
                      <input type="checkbox" name="isActive" defaultChecked={event.isActive} className="h-4 w-4 rounded border-slate-300" />
                      Visible
                    </label>
                    <button type="submit" className="rounded-lg bg-navy px-3.5 py-2.5 text-[12px] font-semibold text-white">
                      Save
                    </button>
                  </div>
                </form>
                <form action={deleteEventAction} className="mt-3">
                  <input type="hidden" name="id" value={event.id} />
                  <DeleteButton label="Delete event" />
                </form>
              </div>
            </details>
          ))
        )}
      </section>
    </div>
  );
}
