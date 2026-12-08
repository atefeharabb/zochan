import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { formatDate } from "@/i18n/config";
import { QUOTE_STATUSES, QUOTE_STATUS_LABELS, QUOTE_STATUS_TONES, type QuoteStatus } from "@/server/status";
import { Banner } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Quote requests", robots: { index: false } };

export default async function AdminQuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("quotes.manage");
  const { status, q, saved, error } = await searchParams;
  const activeStatus = QUOTE_STATUSES.includes(status as QuoteStatus) ? (status as QuoteStatus) : undefined;
  const query = (q ?? "").trim();

  const quotes = await prisma.quoteRequest.findMany({
    where: {
      ...(activeStatus ? { status: activeStatus } : {}),
      ...(query
        ? {
            OR: [
              { trackingCode: { contains: query.toUpperCase() } },
              { company: { contains: query } },
              { email: { contains: query } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const counts = await prisma.quoteRequest.groupBy({ by: ["status"], _count: { status: true } });
  const countMap = new Map(counts.map((row) => [row.status, row._count.status]));

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Commercial</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Quote requests</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">Track every B2B request from submission to completion.</p>
      </header>

      <Banner ok message={saved ? "Updated." : undefined} />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="hide-scrollbar flex gap-1.5 overflow-x-auto">
          <Link
            href="/admin/quotes"
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${
              !activeStatus ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600"
            }`}
          >
            All · {counts.reduce((sum, row) => sum + row._count.status, 0)}
          </Link>
          {QUOTE_STATUSES.map((option) => (
            <Link
              key={option}
              href={`/admin/quotes?status=${option}`}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${
                activeStatus === option ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600"
              }`}
            >
              {QUOTE_STATUS_LABELS[option].en} · {countMap.get(option) ?? 0}
            </Link>
          ))}
        </div>
        <form action="/admin/quotes" className="ms-auto flex gap-2">
          {activeStatus ? <input type="hidden" name="status" value={activeStatus} /> : null}
          <input
            name="q"
            defaultValue={query}
            placeholder="Code, company or email"
            className="admin-input max-w-[240px]"
            aria-label="Search quote requests"
          />
          <button type="submit" className="rounded-lg border border-slate-300 px-3 py-2 text-[11.5px] font-medium text-slate-600">
            Search
          </button>
        </form>
      </div>

      <div className="overflow-hidden rounded-panel border border-slate-200 bg-white">
        {quotes.length === 0 ? (
          <p className="p-10 text-center text-[13px] text-slate-400">No quote requests in this view.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tracking</th>
                  <th>Buyer</th>
                  <th>Product / alloy</th>
                  <th>Country</th>
                  <th>Status</th>
                  <th>Received</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr key={quote.id}>
                    <td className="font-mono text-[11.5px] text-industrial-700" dir="ltr">
                      {quote.trackingCode}
                    </td>
                    <td>
                      <p className="text-[12.5px] font-medium text-navy">{quote.company}</p>
                      <p className="text-[11px] text-slate-400">{quote.fullName}</p>
                    </td>
                    <td className="max-w-[180px] truncate text-[12px] text-slate-500">
                      {quote.productName ?? "—"}
                      {quote.alloyGrade ? ` · ${quote.alloyGrade}` : ""}
                    </td>
                    <td className="text-[12px] text-slate-500">{quote.country}</td>
                    <td>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ${
                          QUOTE_STATUS_TONES[quote.status as QuoteStatus] ?? QUOTE_STATUS_TONES.new
                        }`}
                      >
                        {QUOTE_STATUS_LABELS[quote.status as QuoteStatus]?.en ?? quote.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-[11.5px] text-slate-400">
                      {formatDate(quote.createdAt, "en")}
                    </td>
                    <td className="text-end">
                      <Link href={`/admin/quotes/${quote.id}`} className="text-[12px] font-semibold text-industrial-700 hover:text-copper-600">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
