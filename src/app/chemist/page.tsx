import { db } from "@/db";
import { customerRecords } from "@/db/schema";
import { and, count, desc, gte } from "drizzle-orm";
import { requireTenantContext } from "@/lib/tenant";
import Link from "next/link";
import { FilePlus2, FileText, List, TrendingUp } from "lucide-react";
import { Stat } from "@/components/Stat";
import { EmptyTableRow } from "@/components/EmptyTableRow";
import { formatDate, daysAgo } from "@/lib/format";
import { recordScope } from "@/lib/records";

export const dynamic = "force-dynamic";

export default async function ChemistDashboard() {
  const t = await requireTenantContext();
  const mine = recordScope(t.storeId, t.ctx.user.id);

  const [totals, week, recent] = await Promise.all([
    db.select({ n: count() }).from(customerRecords).where(mine),
    db
      .select({ n: count() })
      .from(customerRecords)
      .where(and(mine, gte(customerRecords.createdAt, daysAgo(7)))),
    db.select().from(customerRecords).where(mine).orderBy(desc(customerRecords.createdAt)).limit(8),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Welcome, {t.ctx.user.email}</h1>
          <p className="page-subtitle">{t.store.name} · Chemist</p>
        </div>
        <Link href="/chemist/records/new" className="btn btn-primary">
          <FilePlus2 className="h-4 w-4" aria-hidden />
          Submit New Record
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="My records" value={totals[0]?.n ?? 0} icon={FileText} />
        <Stat label="Last 7 days" value={week[0]?.n ?? 0} icon={TrendingUp} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <h2 className="font-medium">My recent submissions</h2>
            <Link href="/chemist/records" className="text-sm text-[var(--color-brand-600)] hover:underline">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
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
                {recent.map((r) => (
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
                    <td className="td max-w-[14rem] truncate text-[var(--color-ink-muted)]">{r.description ?? "—"}</td>
                    <td className="td text-[var(--color-ink-muted)]">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <EmptyTableRow
                    colSpan={4}
                    icon={FileText}
                    title="No records yet"
                    hint="Submit your first customer record to see it here."
                  />
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="mb-3 font-medium">Quick actions</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/chemist/records/new" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <FilePlus2 className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Submit a new record
                </Link>
              </li>
              <li>
                <Link href="/chemist/records" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <List className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Browse my records
                </Link>
              </li>
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-medium">Store</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--color-ink-muted)]">Name</dt>
                <dd>{t.store.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--color-ink-muted)]">Role</dt>
                <dd className="capitalize">{t.role.replace("_", " ")}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
