import "server-only";
import { prisma } from "@/lib/prisma";
import { clientIp } from "./security";

export async function logAudit(input: {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
}): Promise<void> {
  try {
    const ip = await clientIp();
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        meta: input.meta ? JSON.stringify(input.meta).slice(0, 2000) : null,
        ip,
      },
    });
  } catch (error) {
    console.error("[audit] failed", error);
  }
}
