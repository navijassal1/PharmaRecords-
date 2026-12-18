import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { customerRecords } from "@/db/schema";
import { requireTenantContext } from "@/lib/tenant";
import { formatDate } from "@/lib/format";
import { recordScope } from "@/lib/records";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic";

export default async function ChemistRecordsPage() {
  const t = await requireTenantContext();
  const rows = await db
    .select()
    .from(customerRecords)
    .where(recordScope(t.storeId, t.ctx.user.id))
    .orderBy(desc(customerRecords.createdAt))
    .limit(100);

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Chemist", href: "/chemist" }, { label: "My records" }]} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">My records</h1>
        <Link href="/chemist/records/new" className="btn btn-primary">
          <FilePlus2 className="h-4 w-4" aria-hidden />
          Submit New Record
        </Link>
      </div>
      <div className="overflow-hidden card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Customer</th>
              <th className="th">Mobile</th>
              <th className="th">Description</th>
              <th className="th">Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="tr-hover">
                <td className="td">
                  <Link
                    href={`/chemist/records/${r.id}`}
                    className="font-medium text-[var(--color-brand-700)] hover:underline"
                  >
                    {r.customerName}
                  </Link>
                </td>
                <td className="td">{r.mobileNumber}</td>
                <td className="td max-w-xs truncate text-[var(--color-ink-muted)]">{r.description ?? "—"}</td>
                <td className="td text-[var(--color-ink-muted)]">{formatDate(r.createdAt)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="td py-8 text-center text-[var(--color-ink-muted)]">No records yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
