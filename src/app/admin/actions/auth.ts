"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/server/auth";
import { loginSchema, passwordPolicy } from "@/server/validation";
import { clientIp, rateLimit } from "@/server/security";
import { logAudit } from "@/server/audit";
import { ensureRolesAndPermissions, superAdminRoleId } from "@/server/rbac";

export async function loginAction(formData: FormData): Promise<void> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) redirect("/admin/login?error=invalid");

  const ip = await clientIp();
  const limit = rateLimit(`login:${ip}`, 8, 15 * 60_000);
  if (!limit.allowed) redirect("/admin/login?error=rate_limited");

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findFirst({
    where: { email, deletedAt: null },
    include: { role: true },
  });

  if (!user || !user.isActive) {
    await logAudit({ action: "login_failed", entity: "user", meta: { email } });
    redirect("/admin/login?error=credentials");
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    await logAudit({ userId: user.id, action: "login_failed", entity: "user", entityId: user.id });
    redirect("/admin/login?error=credentials");
  }

  await createSession(user.id);
  await logAudit({ userId: user.id, action: "login", entity: "user", entityId: user.id });

  const next = parsed.data.next;
  redirect(next && next.startsWith("/admin") ? next : "/admin");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login?logged_out=1");
}

export async function setupAdminAction(formData: FormData): Promise<void> {
  const existing = await prisma.user.count();
  if (existing > 0) redirect("/admin/login?error=already_configured");

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (name.length < 2) redirect("/admin/setup?error=name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) redirect("/admin/setup?error=email");
  if (!passwordPolicy.safeParse(password).success) redirect("/admin/setup?error=password");
  if (password !== confirm) redirect("/admin/setup?error=mismatch");

  await ensureRolesAndPermissions();
  const roleId = await superAdminRoleId();

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password), roleId, isActive: true },
  });

  await logAudit({ userId: user.id, action: "admin_created", entity: "user", entityId: user.id, meta: { source: "setup" } });
  await createSession(user.id);
  redirect("/admin");
}
