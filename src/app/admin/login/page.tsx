import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { loginAction } from "@/app/admin/actions/auth";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/lib/prisma";
import { LogoMark } from "@/components/brand/Logo";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  credentials: "Email or password is incorrect.",
  invalid: "Enter a valid email and a password of at least 8 characters.",
  rate_limited: "Too many sign-in attempts. Please wait 15 minutes and try again.",
  already_configured: "This installation is already configured. Sign in instead.",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; logged_out?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  const { error, next, logged_out } = await searchParams;

  let hasUsers = true;
  try {
    hasUsers = (await prisma.user.count()) > 0;
  } catch {
    hasUsers = false;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy px-5 py-12">
      <div className="pointer-events-none absolute inset-0 hex-pattern opacity-[0.12]" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -end-24 -top-24 h-[420px] w-[420px] rounded-full bg-copper-500/15 blur-[130px]"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-[11.5px] text-slate-400 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          Back to website
        </Link>

        <div className="rounded-panel border border-white/10 bg-white/[0.04] p-7 backdrop-blur">
          <div className="flex items-center gap-3">
            <LogoMark className="h-9 w-9 text-white" />
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-white">Zouchan</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Admin console</p>
            </div>
          </div>

          <h1 className="mt-7 text-xl font-semibold text-white">Sign in</h1>
          <p className="mt-1 text-[12.5px] text-slate-400">
            Authorised staff only. Sessions expire after 8 hours of inactivity.
          </p>

          {error ? (
            <p className="mt-4 rounded-lg bg-rose-500/15 px-3 py-2.5 text-[12px] text-rose-200 ring-1 ring-rose-500/30">
              {ERRORS[error] ?? "Sign in failed."}
            </p>
          ) : null}
          {logged_out ? (
            <p className="mt-4 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-[12px] text-emerald-200 ring-1 ring-emerald-500/20">
              You have been signed out.
            </p>
          ) : null}

          <form action={loginAction} className="mt-6 space-y-4">
            <input type="hidden" name="next" value={next ?? ""} />
            <div>
              <label htmlFor="email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="username"
                dir="ltr"
                className="w-full rounded-lg border border-white/15 bg-navy/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-copper-500 focus:outline-none focus:ring-2 focus:ring-copper-500/30"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                minLength={8}
                className="w-full rounded-lg border border-white/15 bg-navy/60 px-3.5 py-2.5 text-sm text-white focus:border-copper-500 focus:outline-none focus:ring-2 focus:ring-copper-500/30"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-copper-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-copper-600"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Sign in
            </button>
          </form>

          {!hasUsers ? (
            <p className="mt-5 rounded-lg border border-white/10 bg-white/5 p-3 text-[11.5px] leading-relaxed text-slate-400">
              No administrator exists yet.{" "}
              <Link href="/admin/setup" className="font-semibold text-copper-400 hover:text-copper-300">
                Complete first-run setup
              </Link>
              .
            </p>
          ) : null}
        </div>

        <p className="mt-6 text-center text-[10.5px] uppercase tracking-[0.18em] text-slate-600">
          Protected area · All actions are audited
        </p>
      </div>
    </div>
  );
}
