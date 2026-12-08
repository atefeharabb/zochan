import "server-only";
import { prisma } from "@/lib/prisma";
import {
  ALL_PERMISSIONS,
  PERMISSIONS,
  PERMISSION_GROUPS,
  ROLE_DEFINITIONS,
  type PermissionKey,
} from "./permissions";

function groupOf(permission: PermissionKey): string {
  for (const [group, keys] of Object.entries(PERMISSION_GROUPS)) {
    if (keys.includes(permission)) return group;
  }
  return "Platform";
}

export async function ensureRolesAndPermissions(): Promise<void> {
  for (const key of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      update: { label: PERMISSIONS[key], group: groupOf(key) },
      create: { key, label: PERMISSIONS[key], group: groupOf(key) },
    });
  }

  const permissions = await prisma.permission.findMany();
  const byKey = new Map(permissions.map((permission) => [permission.key, permission.id]));

  for (const definition of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { key: definition.key },
      update: { name: definition.name, description: definition.description, isSystem: true },
      create: {
        key: definition.key,
        name: definition.name,
        description: definition.description,
        isSystem: true,
      },
    });

    const ids = definition.permissions
      .map((permission) => byKey.get(permission))
      .filter((id): id is string => Boolean(id));

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    if (ids.length) {
      await prisma.rolePermission.createMany({
        data: ids.map((permissionId) => ({ roleId: role.id, permissionId })),
      });
    }
  }
}

export async function superAdminRoleId(): Promise<string> {
  const role = await prisma.role.findUnique({ where: { key: "super_admin" } });
  if (!role) throw new Error("Roles are not initialised. Run `npm run db:seed` first.");
  return role.id;
}
