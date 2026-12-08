"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorize } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { articleSchema, pageSchema, flattenIssues } from "@/server/validation";
import { locales, type Locale } from "@/i18n/config";
import { slugify } from "@/lib/utils";

function status(
  value: FormDataEntryValue | null,
  primary: string,
  body: string
): string {
  const explicit = String(value ?? "").trim();
  if (["completed", "draft", "needs_review", "missing"].includes(explicit)) {
    if (explicit === "completed" && (!primary.trim() || !body.trim())) return "draft";
    return explicit;
  }
  if (!primary.trim()) return "missing";
  if (!body.trim()) return "draft";
  return "completed";
}

export async function saveArticleAction(formData: FormData): Promise<void> {
  const user = await authorize("articles.manage");
  const id = String(formData.get("id") ?? "");
  const publishedRaw = String(formData.get("publishedAt") ?? "").trim();
  const publishedAt = publishedRaw ? new Date(publishedRaw) : null;

  const translations = locales.map((locale: Locale) => {
    const title = String(formData.get(`title_${locale}`) ?? "").trim();
    const content = String(formData.get(`content_${locale}`) ?? "").trim();
    return {
      locale,
      title,
      excerpt: String(formData.get(`excerpt_${locale}`) ?? "").trim(),
      content,
      tags: String(formData.get(`tags_${locale}`) ?? "").trim(),
      seoTitle: String(formData.get(`seoTitle_${locale}`) ?? "").trim(),
      seoDescription: String(formData.get(`seoDescription_${locale}`) ?? "").trim(),
      status: status(formData.get(`status_${locale}`), title, content),
    };
  });

  const parsed = articleSchema.safeParse({
    slug: slugify(String(formData.get("slug") ?? "")),
    categoryId: String(formData.get("categoryId") ?? ""),
    coverImage: String(formData.get("coverImage") ?? ""),
    status: String(formData.get("status") ?? "draft"),
    publishedAt: publishedRaw,
    translations,
  });

  if (!parsed.success) {
    const issue = Object.values(flattenIssues(parsed.error))[0] ?? "invalid";
    redirect(`/admin/articles/${id ? `${id}?` : "new?"}error=${encodeURIComponent(issue)}`);
  }

  const data = parsed.data;
  const base = {
    slug: data.slug,
    categoryId: data.categoryId || null,
    coverImage: data.coverImage || null,
    status: data.status,
    publishedAt:
      data.status === "published" || data.status === "scheduled"
        ? publishedAt ?? new Date()
        : publishedAt,
    authorId: user.id,
  };

  try {
    const article = id
      ? await prisma.article.update({ where: { id }, data: base })
      : await prisma.article.create({ data: base });

    for (const translation of data.translations) {
      await prisma.articleTranslation.upsert({
        where: { articleId_locale: { articleId: article.id, locale: translation.locale } },
        update: { ...translation },
        create: { articleId: article.id, ...translation },
      });
    }

    await logAudit({
      userId: user.id,
      action: id ? "article_updated" : "article_created",
      entity: "article",
      entityId: article.id,
      meta: { slug: article.slug, status: article.status },
    });
  } catch (error) {
    console.error("[admin] article save failed", error);
    redirect(`/admin/articles/${id || "new"}?error=database`);
  }

  revalidatePath("/", "layout");
  redirect("/admin/articles?saved=1");
}

export async function deleteArticleAction(formData: FormData): Promise<void> {
  const user = await authorize("articles.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/articles?error=missing");
  await prisma.article.update({ where: { id }, data: { deletedAt: new Date(), status: "archived" } });
  await logAudit({ userId: user.id, action: "article_deleted", entity: "article", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/articles?deleted=1");
}

export async function saveArticleCategoryAction(formData: FormData): Promise<void> {
  const user = await authorize("articles.manage");
  const slug = slugify(String(formData.get("slug") ?? ""));
  const nameEn = String(formData.get("name_en") ?? "").trim();
  if (!slug || !nameEn) redirect("/admin/articles?error=category");

  const category = await prisma.articleCategory.upsert({
    where: { slug },
    update: {},
    create: { slug },
  });

  for (const locale of locales) {
    const name = String(formData.get(`name_${locale}`) ?? "").trim() || (locale === "en" ? nameEn : "");
    if (!name) continue;
    await prisma.articleCategoryTranslation.upsert({
      where: { categoryId_locale: { categoryId: category.id, locale } },
      update: { name, status: "completed" },
      create: { categoryId: category.id, locale, name, status: "completed" },
    });
  }

  await logAudit({ userId: user.id, action: "article_category_saved", entity: "articleCategory", entityId: category.id });
  revalidatePath("/", "layout");
  redirect("/admin/articles?saved=1");
}

export async function savePageAction(formData: FormData): Promise<void> {
  const user = await authorize("pages.manage");
  const id = String(formData.get("id") ?? "");

  const translations = locales.map((locale: Locale) => {
    const title = String(formData.get(`title_${locale}`) ?? "").trim();
    const content = String(formData.get(`content_${locale}`) ?? "").trim();
    return {
      locale,
      title,
      content,
      seoTitle: String(formData.get(`seoTitle_${locale}`) ?? "").trim(),
      seoDescription: String(formData.get(`seoDescription_${locale}`) ?? "").trim(),
      status: status(formData.get(`status_${locale}`), title, content),
    };
  });

  const parsed = pageSchema.safeParse({
    slug: slugify(String(formData.get("slug") ?? "")),
    isPublished: formData.get("isPublished") ? ("on" as const) : undefined,
    translations,
  });

  if (!parsed.success) {
    const issue = Object.values(flattenIssues(parsed.error))[0] ?? "invalid";
    redirect(`/admin/pages/${id ? `${id}?` : "new?"}error=${encodeURIComponent(issue)}`);
  }

  const data = parsed.data;
  try {
    const page = id
      ? await prisma.page.update({
          where: { id },
          data: { slug: data.slug, isPublished: Boolean(data.isPublished) },
        })
      : await prisma.page.create({ data: { slug: data.slug, isPublished: Boolean(data.isPublished) } });

    for (const translation of data.translations) {
      await prisma.pageTranslation.upsert({
        where: { pageId_locale: { pageId: page.id, locale: translation.locale } },
        update: { ...translation },
        create: { pageId: page.id, ...translation },
      });
    }

    await logAudit({
      userId: user.id,
      action: id ? "page_updated" : "page_created",
      entity: "page",
      entityId: page.id,
      meta: { slug: page.slug },
    });
  } catch (error) {
    console.error("[admin] page save failed", error);
    redirect(`/admin/pages/${id || "new"}?error=database`);
  }

  revalidatePath("/", "layout");
  redirect("/admin/pages?saved=1");
}

export async function deletePageAction(formData: FormData): Promise<void> {
  const user = await authorize("pages.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/pages?error=missing");
  await prisma.page.delete({ where: { id } });
  await logAudit({ userId: user.id, action: "page_deleted", entity: "page", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/pages?deleted=1");
}

export async function saveFaqAction(formData: FormData): Promise<void> {
  const user = await authorize("pages.manage");
  const id = String(formData.get("id") ?? "");
  const payload = {
    questionFa: String(formData.get("question_fa") ?? "").trim(),
    questionEn: String(formData.get("question_en") ?? "").trim(),
    questionTr: String(formData.get("question_tr") ?? "").trim(),
    answerFa: String(formData.get("answer_fa") ?? "").trim(),
    answerEn: String(formData.get("answer_en") ?? "").trim(),
    answerTr: String(formData.get("answer_tr") ?? "").trim(),
    isActive: Boolean(formData.get("isActive")),
    sortOrder: Number(formData.get("sortOrder") ?? 0) || 0,
  };

  if (!payload.questionEn || !payload.answerEn) redirect("/admin/pages?tab=faq&error=faq");

  const faq = id
    ? await prisma.faq.update({ where: { id }, data: payload })
    : await prisma.faq.create({ data: payload });

  await logAudit({ userId: user.id, action: id ? "faq_updated" : "faq_created", entity: "faq", entityId: faq.id });
  revalidatePath("/", "layout");
  redirect("/admin/pages?tab=faq&saved=1");
}

export async function deleteFaqAction(formData: FormData): Promise<void> {
  const user = await authorize("pages.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/pages?tab=faq");
  await prisma.faq.delete({ where: { id } });
  await logAudit({ userId: user.id, action: "faq_deleted", entity: "faq", entityId: id });
  revalidatePath("/", "layout");
  redirect("/admin/pages?tab=faq&deleted=1");
}
