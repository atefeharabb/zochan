import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Mail,
  MessageSquareQuote,
  Newspaper,
  Package,
  TriangleAlert,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, can } from "@/server/auth";
import { QUOTE_STATUSES, QUOTE_STATUS_LABELS, type QuoteStatus } from "@/server/status";
import { formatDate } from "@/i18n/config";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await getCurrentUser();
  const { denied } = await searchParams;

  const [products, publishedProducts, articles, quotesNew, messagesNew, mediaCount, recentQuotes, productTranslations] =
    await Promise.all([
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.product.count({ where: { status: "published", deletedAt: null } }),
      prisma.article.count({ where: { deletedAt: null } }),
      prisma.quoteRequest.count({ where: { status: "new" } }),
      prisma.contactMessage.count({ where: { status: "new" } }),
      prisma.media.count(),
      prisma.quoteRequest.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
      prisma.productTranslation.groupBy({ by: ["status"], _count: { status: true } }),
    ]);

  const statusCounts = await prisma.quoteRequest.groupBy({ by: ["status"], _count: { status: true } });
  const quotesByStatus = new Map(statusCounts.map((row) => [row.status, row._count.status]));

  const translated = productTranslations.find((row) => row.status === "completed")?._count.status ?? 0;
  const totalTranslations = productTranslations.reduce((sum, row) => sum + row._count.status, 0);
  const coverage = totalTranslations ? Math.round((translated / totalTranslations) * 100) : 0;

  const cards = [
    { icon: Package, label: "Products", value: products, note: `${publishedProducts} published`, href: "/admin/products" },
    { icon: MessageSquareQuote, label: "Open quotes", value: quotesNew, note: "Awaiting review", href: "/admin/quotes" },
    { icon: Mail, label: "New messages", value: messagesNew, note: "Contact & partnership", href: "/admin/messages" },
    { icon: Newspaper, label: "Articles", value: articles, note: `${coverage}% translation coverage`, href: "/admin/articles" },
  ];

  const checks = [
    { label: "Database seeded", done: products > 0 },
    { label: "Media library populated", done: mediaCount > 0 },
    { label: "SMTP notifications", done: Boolean(process.env.SMTP_HOST), hint: "Set SMTP_HOST to enable email" },
    { label: "AUTH_SECRET configured", done: Boolean(process.env.AUTH_SECRET), hint: "Required in production" },
  ];

  return (
    <div className="space-y-6">
      {denied ? (
        <div className="rounded-lg bg-amber-50 p-3.5 text-[12.5px] text-amber-800 ring-1 ring-amber-200">
          Your role does not include access to that section.
        </div>
      ) : null}

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Overview</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy">Welcome back, {user?.name.split(" ")[0]}</h1>
        </div>
        <p className="text-[11.5px] text-slate-400">Signed in as {user?.role.name}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="group rounded-panel border border-slate-200 bg-white p-5 transition-shadow hover:shadow-panel"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-industrial-600">
                <card.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-copper-500" aria-hidden="true" />
            </div>
            <p className="mt-4 font-display text-3xl font-semibold tabular-nums text-navy">{card.value}</p>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-slate-400">{card.label}</p>
            <p className="mt-2 text-[11.5px] text-slate-500">{card.note}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-panel border border-slate-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Latest quote requests</h2>
            {can(user, "quotes.manage") ? (
              <Link href="/admin/quotes" className="text-[11.5px] font-semibold text-industrial-700 hover:text-copper-600">
                View all
              </Link>
            ) : null}
          </div>
          {recentQuotes.length ? (
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Tracking</th>
                    <th>Company</th>
                    <th>Product</th>
                    <th>Status</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {recentQuotes.map((quote) => (
                    <tr key={quote.id}>
                      <td>
                        <Link href={`/admin/quotes/${quote.id}`} className="font-mono text-[11.5px] text-industrial-700">
                          {quote.trackingCode}
                        </Link>
                      </td>
                      <td className="max-w-[160px] truncate">{quote.company}</td>
                      <td className="max-w-[160px] truncate text-slate-500">{quote.productName ?? "—"}</td>
                      <td>
                        <StatusPill status={quote.status as QuoteStatus} />
                      </td>
                      <td className="whitespace-nowrap text-[11.5px] text-slate-400">{formatDate(quote.createdAt, "en")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-[12.5px] text-slate-400">No quote requests yet.</p>
          )}
        </section>

        <div className="space-y-4">
          <section className="rounded-panel border border-slate-200 bg-white p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Pipeline</h2>
            <ul className="mt-3 space-y-2">
              {QUOTE_STATUSES.map((status) => (
                <li key={status} className="flex items-center justify-between text-[12.5px]">
                  <span className="text-slate-600">{QUOTE_STATUS_LABELS[status].en}</span>
                  <span className="font-mono tabular-nums text-slate-400">{quotesByStatus.get(status) ?? 0}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-panel border border-slate-200 bg-white p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Deployment checks</h2>
            <ul className="mt-3 space-y-2.5">
              {checks.map((check) => (
                <li key={check.label} className="flex items-start gap-2 text-[12.5px]">
                  {check.done ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
                  )}
                  <span>
                    <span className={check.done ? "text-slate-600" : "text-slate-500"}>{check.label}</span>
                    {!check.done && check.hint ? (
                      <span className="mt-0.5 flex items-start gap-1 text-[10.5px] text-amber-600">
                        <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                        {check.hint}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: QuoteStatus }) {
  return (
    <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
      {QUOTE_STATUS_LABELS[status]?.en ?? status}
    </span>
  );
}
