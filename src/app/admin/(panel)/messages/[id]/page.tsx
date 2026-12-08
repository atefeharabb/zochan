import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { deleteMessageAction, updateMessageAction } from "@/app/admin/actions/commercial";
import { formatDate } from "@/i18n/config";
import { CONTACT_STATUSES } from "@/server/status";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Message detail", robots: { index: false } };

export default async function MessageDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  await requirePermission("messages.manage");
  const { id } = await params;
  const { saved, error } = await searchParams;

  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) notFound();

  return (
    <div className="space-y-5">
      <Link href="/admin/messages" className="inline-flex items-center gap-2 text-[12px] text-slate-500 hover:text-navy">
        <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        Back to messages
      </Link>

      <header>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-slate-400">
          {message.type} · {formatDate(message.createdAt, "en")}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">{message.subject}</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          {message.name}
          {message.company ? ` · ${message.company}` : ""}
        </p>
      </header>

      <Banner ok message={saved ? "Message updated." : undefined} />
      <Banner message={error ? `Action failed: ${error}` : undefined} />

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-panel border border-slate-200 bg-white p-5 xl:col-span-2">
          <p className="whitespace-pre-wrap text-[13.5px] leading-[1.9] text-slate-700">{message.message}</p>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            <a
              href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-[12px] font-medium text-slate-600 hover:border-navy hover:text-navy"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> Reply by email
            </a>
            {message.phone ? (
              <a
                href={`tel:${message.phone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-[12px] font-medium text-slate-600 hover:border-navy hover:text-navy"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" /> Call
              </a>
            ) : null}
          </div>
        </section>

        <section className="rounded-panel border border-slate-200 bg-white p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Status</h2>
          <form action={updateMessageAction} className="mt-3 space-y-3">
            <input type="hidden" name="id" value={message.id} />
            <select name="status" defaultValue={message.status} className="admin-input">
              {CONTACT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button type="submit" className="w-full rounded-lg bg-navy py-2.5 text-[12.5px] font-semibold text-white">
              Save status
            </button>
          </form>

          <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-[12px]">
            <div>
              <dt className="text-[9.5px] uppercase tracking-wider text-slate-400">Email</dt>
              <dd className="break-all" dir="ltr">
                {message.email}
              </dd>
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

          <form action={deleteMessageAction} className="mt-4 border-t border-slate-100 pt-4">
            <input type="hidden" name="id" value={message.id} />
            <DeleteButton label="Delete message" />
          </form>
        </section>
      </div>
    </div>
  );
}
