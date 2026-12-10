import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { formatDate } from "@/i18n/config";
import { CONTACT_STATUS_LABELS, CONTACT_STATUSES, type ContactStatus } from "@/server/status";
import { Banner } from "@/components/admin/AdminUI";
import { MessageBulkToolbar } from "@/components/admin/MessageBulkToolbar";
import { bulkMessageAction } from "@/app/admin/actions/commercial";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };

const TYPE_LABELS: Record<string, string> = {
  contact: "General",
  cooperation: "Partnership",
  agency: "Agency",
  career: "Career",
};

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  await requirePermission("messages.manage");
  const { status, saved, deleted, error } = await searchParams;
  const activeStatus = CONTACT_STATUSES.includes(status as ContactStatus) ? (status as ContactStatus) : undefined;

  const messages = await prisma.contactMessage.findMany({
    where: activeStatus ? { status: activeStatus } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Commercial</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Messages</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Contact, partnership, agency and career enquiries submitted from the website.
        </p>
      </header>

      <Banner
        ok
        message={
          saved
            ? "Selection updated."
            : deleted
              ? Number(deleted) > 1
                ? `${deleted} messages deleted.`
                : "Message deleted."
              : undefined
        }
      />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <div className="flex flex-wrap gap-1.5">
        <Link
          href="/admin/messages"
          className={`rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${
            !activeStatus ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600"
          }`}
        >
          All
        </Link>
        {CONTACT_STATUSES.map((option) => (
          <Link
            key={option}
            href={`/admin/messages?status=${option}`}
            className={`rounded-full border px-3 py-1.5 text-[11.5px] font-medium ${
              activeStatus === option ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600"
            }`}
          >
            {CONTACT_STATUS_LABELS[option]}
          </Link>
        ))}
      </div>

      {messages.length === 0 ? (
        <p className="rounded-panel border border-dashed border-slate-300 bg-white p-10 text-center text-[13px] text-slate-400">
          No messages in this view.
        </p>
      ) : (
        <form action={bulkMessageAction} id="messages-form" className="space-y-3">
          <MessageBulkToolbar total={messages.length} />

          <div className="space-y-2">
            {messages.map((message) => (
            <div key={message.id} className="flex items-start gap-3">
              <input
                type="checkbox"
                name="ids"
                value={message.id}
                aria-label={`Select ${message.subject}`}
                className="mt-4 h-4 w-4 shrink-0 rounded border-slate-300 accent-industrial-600"
              />
              <details className="min-w-0 flex-1 rounded-panel border border-slate-200 bg-white">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-navy">{message.subject}</p>
                  <p className="text-[11px] text-slate-400">
                    {message.name}
                    {message.company ? ` · ${message.company}` : ""} · {formatDate(message.createdAt, "en")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
                    {TYPE_LABELS[message.type] ?? message.type}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
                    {message.status}
                  </span>
                </div>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-700">{message.message}</p>
                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[11.5px] text-slate-500">
                  <div>
                    <dt className="text-[9.5px] uppercase tracking-wider text-slate-400">Email</dt>
                    <dd dir="ltr">{message.email}</dd>
                  </div>
                  {message.phone ? (
                    <div>
                      <dt className="text-[9.5px] uppercase tracking-wider text-slate-400">Phone</dt>
                      <dd dir="ltr">{message.phone}</dd>
                    </div>
                  ) : null}
                  {message.country ? (
                    <div>
                      <dt className="text-[9.5px] uppercase tracking-wider text-slate-400">Country</dt>
                      <dd>{message.country}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="text-[9.5px] uppercase tracking-wider text-slate-400">Locale</dt>
                    <dd>{message.locale.toUpperCase()}</dd>
                  </div>
                </dl>
                <div className="mt-4">
                  <Link
                    href={`/admin/messages/${message.id}`}
                    className="text-[12px] font-semibold text-industrial-700 hover:text-copper-600"
                  >
                    Open message →
                  </Link>
                </div>
              </div>
              </details>
            </div>
            ))}
          </div>
        </form>
      )}
    </div>
  );
}
