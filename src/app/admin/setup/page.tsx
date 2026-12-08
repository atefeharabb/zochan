import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { setupAdminAction } from "@/app/admin/actions/auth";
import { prisma } from "@/lib/prisma";
import { LogoMark } from "@/components/brand/Logo";

export const metadata: Metadata = {
  title: "First-run setup",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  name: "Enter the administrator's full name.",
  email: "Enter a valid email address.",
  password: "Use at least 12 characters with upper case, lower case, a number and a symbol.",
  mismatch: "The two passwords do not match.",
};

export default async function AdminSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  let count = 0;
  try {
    count = await prisma.user.count();
  } catch {
    count = 0;
  }
  if (count > 0) redirect("/admin/login?error=already_configured");

  const { error } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-5 py-12">
      <div className="w-full max-w-lg rounded-panel border border-white/10 bg-white/[0.04] p-7">
        <div className="flex items-center gap-3">
          <LogoMark className="h-9 w-9 text-white" />
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-white">Zouchan</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">First-run setup</p>
          </div>
        </div>

        <h1 className="mt-6 text-xl font-semibold text-white">Create the super administrator</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-400">
          No default credentials ship with this project. This form works once, creates the first Super Admin and signs
          you in. Choose a strong, unique password stored as a bcrypt hash.
        </p>

        {error ? (
          <p className="mt-4 rounded-lg bg-rose-500/15 px-3 py-2.5 text-[12px] text-rose-200 ring-1 ring-rose-500/30">
            {ERRORS[error] ?? "Setup failed."}
          </p>
        ) : null}

        <form action={setupAdminAction} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Full name
            </label>
            <input
              id="name"
              name="name"
              required
              autoComplete="name"
              className="w-full rounded-lg border border-white/15 bg-navy/60 px-3.5 py-2.5 text-sm text-white focus:border-copper-500 focus:outline-none focus:ring-2 focus:ring-copper-500/30"
            />
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              dir="ltr"
              autoComplete="email"
              className="w-full rounded-lg border border-white/15 bg-navy/60 px-3.5 py-2.5 text-sm text-white focus:border-copper-500 focus:outline-none focus:ring-2 focus:ring-copper-500/30"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                className="w-full rounded-lg border border-white/15 bg-navy/60 px-3.5 py-2.5 text-sm text-white focus:border-copper-500 focus:outline-none focus:ring-2 focus:ring-copper-500/30"
              />
            </div>
            <div>
              <label htmlFor="confirm" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Confirm
              </label>
              <input
                id="confirm"
                name="confirm"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                className="w-full rounded-lg border border-white/15 bg-navy/60 px-3.5 py-2.5 text-sm text-white focus:border-copper-500 focus:outline-none focus:ring-2 focus:ring-copper-500/30"
              />
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-lg bg-white/5 p-3 text-[11.5px] leading-relaxed text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            Minimum 12 characters, including upper and lower case, a number and a symbol.
          </p>

          <button
            type="submit"
            className="w-full rounded-lg bg-copper-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-copper-600"
          >
            Create administrator
          </button>
        </form>
      </div>
    </div>
  );
}
