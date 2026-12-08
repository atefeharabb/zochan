"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { authorize, hashPassword } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { userSchema, passwordPolicy, flattenIssues } from "@/server/validation";

export async function createUserAction(formData: FormData): Promise<void> {
  const actor = await authorize("users.manage");

  const parsed = userSchema.safeParse({
    email: formData.get("email"),
    name: formData.get("name"),
    roleId: formData.get("roleId"),
    isActive: formData.get("isActive") ? ("on" as const) : undefined,
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    const issue = Object.values(flattenIssues(parsed.error))[0] ?? "invalid";
    redirect(`/admin/users?error=${encodeURIComponent(issue)}`);
  }

  const password = passwordPolicy.safeParse(parsed.data.password ?? "");
  if (!password.success) {
    redirect(`/admin/users?error=${encodeURIComponent(password.error.issues[0]?.message ?? "password")}`);
  }

  const exists = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (exists) redirect("/admin/users?error=email_taken");

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email.toLowerCase(),
      name: parsed.data.name,
      roleId: parsed.data.roleId,
      isActive: Boolean(parsed.data.isActive),
      passwordHash: await hashPassword(password.data),
    },
  });

  await logAudit({ userId: actor.id, action: "user_created", entity: "user", entityId: user.id, meta: { email: user.email } });
  redirect("/admin/users?saved=1");
}

export async function updateUserAction(formData: FormData): Promise<void> {
  const actor = await authorize("users.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/users?error=missing");

  const password = String(formData.get("password") ?? "");
  const roleId = String(formData.get("roleId") ?? "");
  const name = String(formData.get("name") ?? "").trim();

  if (password) {
    const check = passwordPolicy.safeParse(password);
    if (!check.success) {
      redirect(`/admin/users?error=${encodeURIComponent(check.error.issues[0]?.message ?? "password")}`);
    }
  }

  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) redirect("/admin/users?error=missing");

  if (target.role.key === "super_admin" && id === actor.id) {
    // Never allow the last super admin to demote themselves.
    const remaining = await prisma.user.count({
      where: { role: { key: "super_admin" }, isActive: true, deletedAt: null, NOT: { id } },
    });
    if (remaining === 0) redirect("/admin/users?error=last_super_admin");
  }

  await prisma.user.update({
    where: { id },
    data: {
      name: name || target.name,
      roleId: roleId || target.roleId,
      isActive: Boolean(formData.get("isActive")),
      ...(password ? { passwordHash: await hashPassword(password) } : {}),
    },
  });

  if (password) {
    await prisma.session.deleteMany({ where: { userId: id } });
  }

  await logAudit({
    userId: actor.id,
    action: password ? "user_password_reset" : "user_updated",
    entity: "user",
    entityId: id,
  });
  redirect("/admin/users?saved=1");
}

export async function archiveUserAction(formData: FormData): Promise<void> {
  const actor = await authorize("users.manage");
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/users?error=missing");
  if (id === actor.id) redirect("/admin/users?error=self_archive");

  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) redirect("/admin/users?error=missing");

  if (target.role.key === "super_admin") {
    const remaining = await prisma.user.count({
      where: { role: { key: "super_admin" }, isActive: true, deletedAt: null, NOT: { id } },
    });
    if (remaining === 0) redirect("/admin/users?error=last_super_admin");
  }

  await prisma.user.update({ where: { id }, data: { isActive: false, deletedAt: new Date() } });
  await prisma.session.deleteMany({ where: { userId: id } });
  await logAudit({ userId: actor.id, action: "user_archived", entity: "user", entityId: id });
  redirect("/admin/users?deleted=1");
}
