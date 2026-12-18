import { db } from "@/db";
import { auditLogs, users, medicalStores } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { ScrollText } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyTableRow } from "@/components/EmptyTableRow";

export const dynamic = "force-dynamic";

export default async function PlatformAuditLogs() {
  const rows = await db
    .select({ log: auditLogs, actorEmail: users.email, storeName: medicalStores.name })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .leftJoin(medicalStores, eq(auditLogs.storeId, medicalStores.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);

  return (
    <div>
      <Breadcrumbs items={[{ label: "Platform", href: "/platform" }, { label: "Audit logs" }]} />
      <h1 className="mb-4 page-title">Platform audit log</h1>
      <div className="overflow-hidden card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Time (UTC)</th>
              <th className="th">Actor</th>
              <th className="th">Store</th>
              <th className="th">Action</th>
              <th className="th">Entity</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.log.id} className="tr-hover">
                <td className="td font-mono text-xs text-[var(--color-ink-muted)]">
                  {formatDateTime(r.log.createdAt)}
                </td>
                <td className="td">{r.actorEmail ?? "—"}</td>
                <td className="td">{r.storeName ?? "platform"}</td>
                <td className="td font-mono text-xs">{r.log.action}</td>
                <td className="td text-[var(--color-ink-muted)]">
                  {r.log.entityType}:{r.log.entityId?.slice(0, 8)}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <EmptyTableRow
                colSpan={5}
                icon={ScrollText}
                title="No audit events yet"
                hint="Actions across the platform will be recorded here."
              />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
