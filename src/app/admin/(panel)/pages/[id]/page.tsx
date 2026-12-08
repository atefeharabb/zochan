import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { pickTranslation } from "@/lib/utils";
import { deletePageAction } from "@/app/admin/actions/content";
import type { Locale } from "@/i18n/config";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";
import { PageForm, type PageFormData } from "../PageForm";

export const metadata: Metadata = { title: "Edit page", robots: { index: false } };

export default async function EditPagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePermission("pages.manage");
  const { id } = await params;
  const { error } = await searchParams;

  const page = await prisma.page.findUnique({ where: { id }, include: { translations: true } });
  if (!page) notFound();

  const locales: Locale[] = ["fa", "en", "tr"];
  const formData: PageFormData = {
    id: page.id,
    slug: page.slug,
    isPublished: page.isPublished,
    translations: Object.fromEntries(
      locales.map((locale) => {
        const translation = pickTranslation(page.translations, locale);
        return [
          locale,
          {
            title: translation?.title ?? "",
            content: translation?.content ?? "",
            seoTitle: translation?.seoTitle ?? "",
            seoDescription: translation?.seoDescription ?? "",
            status: translation?.status ?? "missing",
          },
        ];
      })
    ) as PageFormData["translations"],
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
          <h1 className="mt-1 text-2xl font-semibold text-navy">
            {pickTranslation(page.translations, "en")?.title ?? page.slug}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <form action={deletePageAction}>
            <input type="hidden" name="id" value={page.id} />
            <DeleteButton label="Delete page" />
          </form>
        </div>
      </header>
      <Banner message={error ? `Could not save: ${error}` : undefined} />
      <PageForm page={formData} />
    </div>
  );
}
