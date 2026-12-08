import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import { Banner } from "@/components/admin/AdminUI";
import { ArticleForm, emptyArticle } from "../ArticleForm";

export const metadata: Metadata = { title: "New article", robots: { index: false } };

export default async function NewArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePermission("articles.manage");
  const { error } = await searchParams;
  const categories = await prisma.articleCategory.findMany({ include: { translations: true } });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">New article</h1>
      </header>
      <Banner message={error ? `Could not save: ${error}` : undefined} />
      <ArticleForm
        article={emptyArticle()}
        categories={categories.map((category) => ({
          id: category.id,
          label: pickTranslation(category.translations, "en")?.name ?? category.slug,
        }))}
      />
    </div>
  );
}
