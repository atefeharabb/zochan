import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Mail, Paperclip, Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { addQuoteNoteAction, updateQuoteAction } from "@/app/admin/actions/commercial";
import { formatDate, type Locale } from "@/i18n/config";
import { formatBytes } from "@/lib/utils";
import { QUOTE_STATUSES, QUOTE_STATUS_LABELS, QUOTE_STATUS_TONES, type QuoteStatus } from "@/server/status";
import { Banner } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Quote detail", robots: { index: false } };

export default async function QuoteDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requirePermission("quotes.manage");
  const { id } = await params;
  const { saved, error } = await searchParams;

  const quote = await prisma.quoteRequest.findUnique({
    where: { id },
    include: {
      attachments: true,
      notes: { include: { user: true }, orderBy: { createdAt: "desc" } },
      product: { include: { translations: true } },
    },
  });
  if (!quote) notFound();

  const productName = quote.product?.translations.find((translation) => translation.locale === (quote.locale as Locale))?.name;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/quotes" className="inline-flex items-center gap-2 text-[12px] text-slate-500 hover:text-navy">
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          Back to quote requests
        </Link>
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider ring-1 ${
            QUOTE_STATUS_TONES[quote.status as QuoteStatus] ?? QUOTE_STATUS_TONES.new
          }`}
        >
          {QUOTE_STATUS_LABELS[quote.status as QuoteStatus]?.en ?? quote.status}
        </span>
      </div>

      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400" dir="ltr">
          {quote.trackingCode}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">{quote.company}</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          {quote.fullName} · received {formatDate(quote.createdAt, "en")} · {quote.locale.toUpperCase()}
        </p>
      </header>

      <Banner ok message={saved ? "Quote updated." : undefined} />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-panel border border-slate-200 bg-white p-5 xl:col-span-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Request details</h2>
          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {[
              ["Product", productName ?? quote.productName ?? "—"],
              ["Alloy grade", quote.alloyGrade || "—"],
              ["Shape", quote.shape || "—"],
              ["Diameter", quote.diameter || "—"],
              ["Length", quote.length || "—"],
              ["Quantity", [quote.quantity, quote.unit].filter(Boolean).join(" ") || "—"],
              ["Country", quote.country],
              ["Email", quote.email],
              ["Phone", quote.phone],
              ["Locale", quote.locale.toUpperCase()],
            ].map(([label, value]) => (
              <div key={label} className="border-b border-slate-100 pb-2">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">{label}</dt>
                <dd className="mt-0.5 text-[13px] text-slate-700" dir="auto">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {quote.requirements ? (
            <div className="mt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Technical requirements</p>
              <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-700">{quote.requirements}</p>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={`mailto:${quote.email}?subject=${encodeURIComponent(`Quote ${quote.trackingCode}`)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-[12px] font-medium text-slate-600 hover:border-navy hover:text-navy"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> Email buyer
            </a>
            <a
              href={`tel:${quote.phone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-[12px] font-medium text-slate-600 hover:border-navy hover:text-navy"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" /> Call buyer
            </a>
          </div>

          {quote.attachments.length ? (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Attachments</h3>
              <ul className="mt-2 space-y-1.5">
                {quote.attachments.map((attachment) => (
                  <li key={attachment.id}>
                    <a
                      href={attachment.path}
                      className="inline-flex items-center gap-2 text-[12.5px] text-industrial-700 hover:text-copper-600"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {attachment.filename}
                      <span className="text-[10.5px] text-slate-400">({formatBytes(attachment.size)})</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex items-start gap-1.5 text-[10.5px] text-slate-400">
                <Paperclip className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                Files are stored outside the public web root and are only downloadable by signed-in administrators.
              </p>
            </div>
          ) : null}
        </section>

        <div className="space-y-4">
          <section className="rounded-panel border border-slate-200 bg-white p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Update status</h2>
            <form action={updateQuoteAction} className="mt-4 space-y-3">
              <input type="hidden" name="quoteId" value={quote.id} />
              <div>
                <label className="admin-label" htmlFor="status">
                  Status
                </label>
                <select id="status" name="status" defaultValue={quote.status} className="admin-input">
                  {QUOTE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {QUOTE_STATUS_LABELS[status].en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="admin-label" htmlFor="note">
                  Note to the buyer (optional)
                </label>
                <textarea id="note" name="note" rows={3} className="admin-input" />
              </div>
              <label className="flex items-start gap-2 text-[11.5px] text-slate-600">
                <input type="checkbox" name="isInternal" className="mt-0.5 h-4 w-4 rounded border-slate-300" />
                Keep this note internal (not emailed to the buyer)
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-navy py-2.5 text-[12.5px] font-semibold text-white hover:bg-navy-800"
              >
                Save status
              </button>
              <p className="text-[10.5px] leading-relaxed text-slate-400">
                Status changes trigger a localized email when SMTP is configured.
              </p>
            </form>
          </section>

          <section className="rounded-panel border border-slate-200 bg-white p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Internal note</h2>
            <form action={addQuoteNoteAction} className="mt-3 space-y-2">
              <input type="hidden" name="quoteId" value={quote.id} />
              <textarea name="body" rows={3} required className="admin-input" placeholder="Internal follow-up…" />
              <label className="flex items-center gap-2 text-[11.5px] text-slate-600">
                <input type="checkbox" name="isInternal" defaultChecked className="h-4 w-4 rounded border-slate-300" />
                Internal only
              </label>
              <button type="submit" className="w-full rounded-lg border border-slate-300 py-2 text-[12px] font-semibold text-slate-700 hover:border-navy">
                Add note
              </button>
            </form>
          </section>
        </div>
      </div>

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">History</h2>
        <ul className="mt-4 space-y-3">
          {quote.notes.length === 0 ? (
            <li className="text-[12.5px] text-slate-400">No notes yet.</li>
          ) : (
            quote.notes.map((note) => (
              <li key={note.id} className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                <div className="flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-wider text-slate-400">
                  <span>{formatDate(note.createdAt, "en")}</span>
                  {note.user ? <span>· {note.user.name}</span> : null}
                  {note.statusChange ? (
                    <span className="rounded bg-white px-1.5 py-0.5 text-[9.5px] text-copper-600 ring-1 ring-copper-200">
                      {note.statusChange}
                    </span>
                  ) : null}
                  <span className="rounded bg-white px-1.5 py-0.5 text-[9.5px] ring-1 ring-slate-200">
                    {note.isInternal ? "internal" : "buyer-visible"}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-slate-700">{note.body}</p>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
