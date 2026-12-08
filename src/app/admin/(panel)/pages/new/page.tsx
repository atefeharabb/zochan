import type { Metadata } from "next";
import { requirePermission } from "@/server/auth";
import { Banner } from "@/components/admin/AdminUI";
import { PageForm, emptyPage } from "../PageForm";

export const metadata: Metadata = { title: "New page", robots: { index: false } };

export default async function NewPagePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePermission("pages.manage");
  const { error } = await searchParams;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Content</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">New page</h1>
      </header>
      <Banner message={error ? `Could not save: ${error}` : undefined} />
      <PageForm page={emptyPage()} />
    </div>
  );
}
