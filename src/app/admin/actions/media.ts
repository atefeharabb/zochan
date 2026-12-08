"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorize } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { deleteUpload, storeUpload } from "@/server/storage";
import { sanitizeLine } from "@/server/security";

export async function uploadMediaAction(formData: FormData): Promise<void> {
  const user = await authorize("media.manage");
  const file = formData.get("file");
  const category = sanitizeLine(String(formData.get("category") ?? "general"), 40) || "general";

  if (!(file instanceof File) || file.size === 0) redirect("/admin/media?error=empty");

  const result = await storeUpload(file, { kind: "media", allowImages: true, optimizeImage: true });
  if (!result.ok) redirect(`/admin/media?error=${result.code}`);

  const media = await prisma.media.create({
    data: {
      filename: result.file.filename,
      path: result.file.path,
      category,
      mime: result.file.mime,
      size: result.file.size,
      width: result.file.width ?? null,
      height: result.file.height ?? null,
      variants: JSON.stringify([{ width: result.file.width ?? 1600, path: result.file.path }]),
      altFa: sanitizeLine(String(formData.get("alt_fa") ?? ""), 300) || null,
      altEn: sanitizeLine(String(formData.get("alt_en") ?? ""), 300) || null,
      altTr: sanitizeLine(String(formData.get("alt_tr") ?? ""), 300) || null,
    },
  });

  await logAudit({ userId: user.id, action: "media_uploaded", entity: "media", entityId: media.id, meta: { category } });
  revalidatePath("/", "layout");
  redirect("/admin/media?saved=1");
}

export async function updateMediaAction(formData: FormData): Promise<void> {
  const user = await authorize("media.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/media?error=missing");

  await prisma.media.update({
    where: { id },
    data: {
      category: sanitizeLine(String(formData.get("category") ?? "general"), 40) || "general",
      altFa: sanitizeLine(String(formData.get("alt_fa") ?? ""), 300) || null,
      altEn: sanitizeLine(String(formData.get("alt_en") ?? ""), 300) || null,
      altTr: sanitizeLine(String(formData.get("alt_tr") ?? ""), 300) || null,
    },
  });

  await logAudit({ userId: user.id, action: "media_updated", entity: "media", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/media?saved=1");
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
  const user = await authorize("media.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/media?error=missing");

  const media = await prisma.media.findUnique({ where: { id } });
  if (media) {
    await prisma.galleryItem.deleteMany({ where: { mediaId: media.id } });
    await prisma.media.delete({ where: { id: media.id } });
    await deleteUpload(media.path);
    await logAudit({ userId: user.id, action: "media_deleted", entity: "media", entityId: id });
  }

  revalidatePath("/", "layout");
  redirect("/admin/media?deleted=1");
}

async function plantGalleryId(): Promise<string> {
  const existing = await prisma.gallery.findUnique({ where: { slug: "plant" } });
  if (existing) return existing.id;
  const created = await prisma.gallery.create({
    data: { slug: "plant", titleFa: "گالری کارخانه", titleEn: "Plant gallery", titleTr: "Tesis galerisi" },
  });
  return created.id;
}

export async function addGalleryItemAction(formData: FormData): Promise<void> {
  const user = await authorize("gallery.manage");
  const mediaId = String(formData.get("mediaId") ?? "");
  if (!mediaId) redirect("/admin/gallery?error=missing");

  const galleryId = await plantGalleryId();
  const count = await prisma.galleryItem.count({ where: { galleryId } });

  const item = await prisma.galleryItem.create({
    data: {
      galleryId,
      mediaId,
      captionFa: sanitizeLine(String(formData.get("caption_fa") ?? ""), 200) || null,
      captionEn: sanitizeLine(String(formData.get("caption_en") ?? ""), 200) || null,
      captionTr: sanitizeLine(String(formData.get("caption_tr") ?? ""), 200) || null,
      sortOrder: count + 1,
    },
  });

  await logAudit({ userId: user.id, action: "gallery_item_added", entity: "galleryItem", entityId: item.id });
  revalidatePath("/", "layout");
  redirect("/admin/gallery?saved=1");
}

export async function removeGalleryItemAction(formData: FormData): Promise<void> {
  const user = await authorize("gallery.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/gallery?error=missing");

  await prisma.galleryItem.delete({ where: { id } });
  await logAudit({ userId: user.id, action: "gallery_item_removed", entity: "galleryItem", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/gallery?deleted=1");
}

export async function moveGalleryItemAction(formData: FormData): Promise<void> {
  const user = await authorize("gallery.manage");
  const id = String(formData.get("id") ?? "");
  const direction = String(formData.get("direction") ?? "up");
  if (!id) redirect("/admin/gallery");

  const item = await prisma.galleryItem.findUnique({ where: { id } });
  if (!item) redirect("/admin/gallery");

  const neighbour = await prisma.galleryItem.findFirst({
    where: {
      galleryId: item.galleryId,
      sortOrder: direction === "up" ? { lt: item.sortOrder } : { gt: item.sortOrder },
    },
    orderBy: { sortOrder: direction === "up" ? "desc" : "asc" },
  });

  if (neighbour) {
    await prisma.$transaction([
      prisma.galleryItem.update({ where: { id: item.id }, data: { sortOrder: neighbour.sortOrder } }),
      prisma.galleryItem.update({ where: { id: neighbour.id }, data: { sortOrder: item.sortOrder } }),
    ]);
  }

  await logAudit({ userId: user.id, action: "gallery_reordered", entity: "galleryItem", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/gallery");
}
