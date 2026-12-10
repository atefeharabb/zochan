"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorize } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { quoteStatusSchema, flattenIssues } from "@/server/validation";
import { sendQuoteStatusUpdate } from "@/server/mail";
import { sanitizeText } from "@/server/security";
import type { Locale } from "@/i18n/config";

export async function updateQuoteAction(formData: FormData): Promise<void> {
  const user = await authorize("quotes.manage");
  const quoteId = String(formData.get("quoteId") ?? "");
  if (!quoteId) redirect("/admin/quotes?error=missing");

  const parsed = quoteStatusSchema.safeParse({
    status: formData.get("status"),
    note: formData.get("note") ?? "",
    isInternal: formData.get("isInternal") ? ("on" as const) : undefined,
  });

  if (!parsed.success) {
    const issue = Object.values(flattenIssues(parsed.error))[0] ?? "invalid";
    redirect(`/admin/quotes/${quoteId}?error=${encodeURIComponent(issue)}`);
  }

  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } });
  if (!quote) redirect("/admin/quotes?error=missing");

  const data = parsed.data;
  const statusChanged = quote.status !== data.status;

  await prisma.quoteRequest.update({ where: { id: quoteId }, data: { status: data.status } });

  const note = sanitizeText(data.note ?? "", 2000);
  if (note || statusChanged) {
    await prisma.quoteNote.create({
      data: {
        quoteRequestId: quoteId,
        userId: user.id,
        body: note || `Status changed to ${data.status}.`,
        isInternal: data.isInternal ? true : false,
        statusChange: statusChanged ? data.status : null,
      },
    });
  }

  await logAudit({
    userId: user.id,
    action: "quote_updated",
    entity: "quoteRequest",
    entityId: quoteId,
    meta: { status: data.status, statusChanged },
  });

  if (statusChanged) {
    await sendQuoteStatusUpdate({
      trackingCode: quote.trackingCode,
      email: quote.email,
      locale: quote.locale as Locale,
      status: data.status,
    });
  }

  revalidatePath("/admin/quotes");
  redirect(`/admin/quotes/${quoteId}?saved=1`);
}

export async function addQuoteNoteAction(formData: FormData): Promise<void> {
  const user = await authorize("quotes.manage");
  const quoteId = String(formData.get("quoteId") ?? "");
  const body = sanitizeText(String(formData.get("body") ?? ""), 2000);
  if (!quoteId || !body) redirect(`/admin/quotes/${quoteId || ""}?error=note`);

  await prisma.quoteNote.create({
    data: {
      quoteRequestId: quoteId,
      userId: user.id,
      body,
      isInternal: formData.get("isInternal") ? true : false,
    },
  });

  await logAudit({ userId: user.id, action: "quote_note_added", entity: "quoteRequest", entityId: quoteId });
  redirect(`/admin/quotes/${quoteId}?saved=1`);
}

export async function updateMessageAction(formData: FormData): Promise<void> {
  const user = await authorize("messages.manage");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "new");
  if (!id) redirect("/admin/messages?error=missing");
  if (!["new", "read", "replied", "archived"].includes(status)) redirect(`/admin/messages/${id}?error=status`);

  await prisma.contactMessage.update({ where: { id }, data: { status } });
  await logAudit({ userId: user.id, action: "message_updated", entity: "contactMessage", entityId: id, meta: { status } });
  redirect(`/admin/messages/${id}?saved=1`);
}

export async function bulkMessageAction(formData: FormData): Promise<void> {
  const user = await authorize("messages.manage");
  const ids = formData
    .getAll("ids")
    .map((value) => String(value))
    .filter(Boolean);
  const op = String(formData.get("op") ?? "");

  if (ids.length === 0) redirect("/admin/messages?error=empty");

  if (op === "delete") {
    await prisma.contactMessage.deleteMany({ where: { id: { in: ids } } });
    await logAudit({
      userId: user.id,
      action: "message_bulk_deleted",
      entity: "contactMessage",
      meta: { count: ids.length },
    });
    redirect(`/admin/messages?deleted=${ids.length}`);
  }

  if (["new", "read", "replied", "archived"].includes(op)) {
    await prisma.contactMessage.updateMany({ where: { id: { in: ids } }, data: { status: op } });
    await logAudit({
      userId: user.id,
      action: "message_bulk_updated",
      entity: "contactMessage",
      meta: { status: op, count: ids.length },
    });
    redirect("/admin/messages?saved=1");
  }

  redirect("/admin/messages?error=op");
}

export async function deleteMessageAction(formData: FormData): Promise<void> {
  const user = await authorize("messages.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/messages?error=missing");

  await prisma.contactMessage.delete({ where: { id } });
  await logAudit({ userId: user.id, action: "message_deleted", entity: "contactMessage", entityId: id });
  redirect("/admin/messages?deleted=1");
}
