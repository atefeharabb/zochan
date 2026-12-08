import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import { deleteArticleAction } from "@/app/admin/actions/content";
import type { Locale } from "@/i18n/config";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";
import { ArticleForm, type ArticleFormData } from "../ArticleForm";

export const metadata: Metadata = { title: "Edit article", robots: { index: false } };

function toLocalInput(date: Date | null): string {
  if (!date) return "";
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export default async function EditArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePermission("articles.manage");
  const { id } = await params;
  const { error } = await searchParams;

  const article = await prisma.article.findFirst({
    where: { id, deletedAt: null },
    include: { translations: true },
  });
  if (!article) notFound();

  const categories = await prisma.articleCategory.findMany({ include: { translations: true } });
  const locales: Locale[] = ["fa", "en", "tr"];

  const formData: ArticleFormData = {
    id: article.id,
    slug: article.slug,
    categoryId: article.categoryId ?? "",
    coverImage: article.coverImage ?? "",
    status: article.status,
    publishedAt: toLocalInput(article.publishedAt),
    translations: Object.fromEntries(
      locales.map((locale) => {
        const translation = pickTranslation(article.translations, locale);
        return [
          locale,
          {
            title: translation?.title ?? "",
            excerpt: translation?.excerpt ?? "",
            content: translation?.content ?? "",
            tags: translation?.tags ?? "",
            seoTitle: translation?.seoTitle ?? "",
            seoDescription: translation?.seoDescription ?? "",
            status: translation?.status ?? "missing",
          },
        ];
      })
    ) as ArticleFormData["translations"],
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy">
            {pickTranslation(article.translations, "en")?.title ?? article.slug}
          </h1>
        </div>
        <form action={deleteArticleAction}>
          <input type="hidden" name="id" value={article.id} />
          <DeleteButton label="Archive article" />
        </form>
      </header>
      <Banner message={error ? `Could not save: ${error}` : undefined} />
      <ArticleForm
        article={formData}
        categories={categories.map((category) => ({
          id: category.id,
          label: pickTranslation(category.translations, "en")?.name ?? category.slug,
        }))}
      />
    </div>
  );
}
