"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorize } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { sanitizeLine, sanitizeText } from "@/server/security";
import { slugify } from "@/lib/utils";

export async function saveEventAction(formData: FormData): Promise<void> {
  const user = await authorize("pages.manage");
  const id = String(formData.get("id") ?? "");
  const slug = slugify(String(formData.get("slug") ?? ""));
  if (!slug) redirect(`/admin/events${id ? `/${id}` : ""}?error=slug`);

  const start = String(formData.get("startDate") ?? "").trim();
  const end = String(formData.get("endDate") ?? "").trim();

  const payload = {
    slug,
    titleFa: sanitizeLine(String(formData.get("title_fa") ?? ""), 200),
    titleEn: sanitizeLine(String(formData.get("title_en") ?? ""), 200),
    titleTr: sanitizeLine(String(formData.get("title_tr") ?? ""), 200),
    summaryFa: sanitizeText(String(formData.get("summary_fa") ?? ""), 800) || null,
    summaryEn: sanitizeText(String(formData.get("summary_en") ?? ""), 800) || null,
    summaryTr: sanitizeText(String(formData.get("summary_tr") ?? ""), 800) || null,
    location: sanitizeLine(String(formData.get("location") ?? ""), 200) || null,
    startDate: start ? new Date(start) : null,
    endDate: end ? new Date(end) : null,
    coverImage: sanitizeLine(String(formData.get("coverImage") ?? ""), 300) || null,
    externalUrl: sanitizeLine(String(formData.get("externalUrl") ?? ""), 300) || null,
    isActive: Boolean(formData.get("isActive")),
  };

  if (!payload.titleEn) redirect(`/admin/events${id ? `/${id}` : ""}?error=title`);

  try {
    const event = id
      ? await prisma.event.update({ where: { id }, data: payload })
      : await prisma.event.create({ data: payload });
    await logAudit({
      userId: user.id,
      action: id ? "event_updated" : "event_created",
      entity: "event",
      entityId: event.id,
      meta: { slug },
    });
  } catch (error) {
    console.error("[admin] event save failed", error);
    redirect(`/admin/events${id ? `/${id}` : ""}?error=database`);
  }

  revalidatePath("/", "layout");
  redirect("/admin/events?saved=1");
}

export async function deleteEventAction(formData: FormData): Promise<void> {
  const user = await authorize("pages.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/events?error=missing");
  await prisma.event.delete({ where: { id } });
  await logAudit({ userId: user.id, action: "event_deleted", entity: "event", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/events?deleted=1");
}
