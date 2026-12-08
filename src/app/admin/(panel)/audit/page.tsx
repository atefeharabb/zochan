import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/server/auth";
import { formatDate } from "@/i18n/config";

export const metadata: Metadata = { title: "Audit log", robots: { index: false } };

export default async function AdminAuditPage() {
  await requirePermission("audit.view");

  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-slate-400">Governance</p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">Audit log</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          The last 150 administrative actions. Logs record who changed what and are never editable.
        </p>
      </header>

      <div className="overflow-hidden rounded-panel border border-slate-200 bg-white">
        {logs.length === 0 ? (
          <p className="p-10 text-center text-[13px] text-slate-400">No activity recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap text-[11.5px] text-slate-500">{formatDate(log.createdAt, "en")}</td>
                    <td className="text-[12px] text-navy">{log.user?.name ?? "system"}</td>
                    <td>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-600">
                        {log.action}
                      </span>
                    </td>
                    <td className="font-mono text-[10.5px] text-slate-400" dir="ltr">
                      {log.entity ?? "—"}
                      {log.entityId ? `:${log.entityId.slice(0, 8)}` : ""}
                    </td>
                    <td className="font-mono text-[10.5px] text-slate-400" dir="ltr">
                      {log.ip ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
