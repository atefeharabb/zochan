import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { archiveUserAction, createUserAction, updateUserAction } from "@/app/admin/actions/users";
import { formatDate } from "@/i18n/config";
import { Banner, DeleteButton } from "@/components/admin/AdminUI";

export const metadata: Metadata = { title: "Users", robots: { index: false } };

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  content_manager: "Content Manager",
  product_manager: "Product Manager",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  const actor = await requirePermission("users.manage");
  const { saved, deleted, error } = await searchParams;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      where: { deletedAt: null },
      include: { role: { include: { permissions: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.role.findMany({ include: { permissions: true }, orderBy: { key: "asc" } }),
  ]);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Governance</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Users &amp; roles</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Access is permission-based. Passwords are hashed with bcrypt and never stored or displayed in plain text.
        </p>
      </header>

      <Banner ok message={saved ? "User saved." : deleted ? "User archived." : undefined} />
      <Banner message={error ? `Action failed: ${error.replace(/_/g, " ")}` : undefined} />

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          <UserPlus className="h-4 w-4" aria-hidden="true" /> Invite a team member
        </h2>
        <form action={createUserAction} className="mt-4 grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label className="admin-label" htmlFor="name">
              Full name
            </label>
            <input id="name" name="name" required className="admin-input" />
          </div>
          <div className="lg:col-span-3">
            <label className="admin-label" htmlFor="email">
              Email
            </label>
            <input id="email" name="email" type="email" required className="admin-input" dir="ltr" />
          </div>
          <div className="lg:col-span-2">
            <label className="admin-label" htmlFor="roleId">
              Role
            </label>
            <select id="roleId" name="roleId" className="admin-input" required>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {ROLE_LABELS[role.key] ?? role.name}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-3">
            <label className="admin-label" htmlFor="password">
              Temporary password
            </label>
            <input id="password" name="password" type="password" required className="admin-input" dir="ltr" minLength={12} />
            <p className="mt-1 text-[10.5px] text-slate-400">12+ characters with upper, lower, number and symbol.</p>
          </div>
          <div className="flex items-end gap-3 lg:col-span-1">
            <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
              <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 rounded border-slate-300" />
              Active
            </label>
          </div>
          <div className="lg:col-span-12">
            <button
              type="submit"
              className="rounded-lg bg-navy px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-navy-800"
            >
              Create user
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-2">
        {users.map((user) => (
          <details key={user.id} className="rounded-panel border border-slate-200 bg-white">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="text-[13px] font-medium text-navy">
                  {user.name}
                  {user.id === actor.id ? <span className="ms-2 text-[10px] uppercase tracking-wider text-copper-600">you</span> : null}
                </p>
                <p className="text-[11px] text-slate-400" dir="ltr">
                  {user.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  {ROLE_LABELS[user.role.key] ?? user.role.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ring-1 ${
                    user.isActive
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-rose-50 text-rose-700 ring-rose-200"
                  }`}
                >
                  {user.isActive ? "active" : "disabled"}
                </span>
              </div>
            </summary>

            <div className="border-t border-slate-100 p-5">
              <form action={updateUserAction} className="grid gap-3 lg:grid-cols-12">
                <input type="hidden" name="id" value={user.id} />
                <div className="lg:col-span-3">
                  <label className="admin-label">Name</label>
                  <input name="name" defaultValue={user.name} className="admin-input" />
                </div>
                <div className="lg:col-span-3">
                  <label className="admin-label">Role</label>
                  <select name="roleId" defaultValue={user.roleId} className="admin-input">
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {ROLE_LABELS[role.key] ?? role.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <label className="admin-label">New password (optional)</label>
                  <input name="password" type="password" className="admin-input" dir="ltr" minLength={12} />
                  <p className="mt-1 text-[10.5px] text-slate-400">Resetting a password signs the user out everywhere.</p>
                </div>
                <div className="flex items-end gap-3 lg:col-span-3">
                  <label className="flex items-center gap-2 pb-2.5 text-[12px] text-slate-600">
                    <input type="checkbox" name="isActive" defaultChecked={user.isActive} className="h-4 w-4 rounded border-slate-300" />
                    Active
                  </label>
                  <button type="submit" className="rounded-lg bg-navy px-3.5 py-2.5 text-[12px] font-semibold text-white">
                    Save
                  </button>
                </div>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <p className="text-[10.5px] text-slate-400">
                  {user.role.permissions.length} permissions · created {formatDate(user.createdAt, "en")}
                  {user.lastLoginAt ? ` · last login ${formatDate(user.lastLoginAt, "en")}` : ""}
                </p>
                {user.id === actor.id ? null : (
                  <form action={archiveUserAction}>
                    <input type="hidden" name="id" value={user.id} />
                    <DeleteButton label="Disable & archive" />
                  </form>
                )}
              </div>
            </div>
          </details>
        ))}
      </section>

      <section className="rounded-panel border border-slate-200 bg-white p-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-500">Role matrix</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((role) => (
            <div key={role.id} className="rounded-lg border border-slate-200 p-3">
              <p className="text-[12.5px] font-semibold text-navy">{ROLE_LABELS[role.key] ?? role.name}</p>
              <p className="mt-1 text-[10.5px] text-slate-400">{role.permissions.length} permissions</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
