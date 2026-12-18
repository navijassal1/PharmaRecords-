import { db } from "@/db";
import { medicalStores, customerRecords, storeMembers } from "@/db/schema";
import { count, desc } from "drizzle-orm";
import Link from "next/link";
import {
  BadgeCheck,
  FileSearch,
  FileText,
  ScrollText,
  Search,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { Stat } from "@/components/Stat";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyTableRow } from "@/components/EmptyTableRow";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PlatformDashboard() {
  const [stores, records, members, recentStores] = await Promise.all([
    db.select({ n: count() }).from(medicalStores),
    db.select({ n: count() }).from(customerRecords),
    db.select({ n: count() }).from(storeMembers),
    db.select().from(medicalStores).orderBy(desc(medicalStores.createdAt)).limit(8),
  ]);
  const byStatus = await db.select({ status: medicalStores.status }).from(medicalStores);
  const statusCounts = byStatus.reduce<Record<string, number>>((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});
  const activeStores = statusCounts["active"] ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Platform dashboard</h1>
          <p className="page-subtitle">Multi-tenant overview</p>
        </div>
        <div className="flex gap-2">
          <Link href="/platform/stores" className="btn btn-primary">
            <Store className="h-4 w-4" aria-hidden />
            Manage stores
          </Link>
          <Link href="/platform/records" className="btn btn-secondary">
            <Search className="h-4 w-4" aria-hidden />
            Record lookup
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Medical stores" value={stores[0]?.n ?? 0} icon={Store} />
        <Stat label="Active stores" value={activeStores} icon={BadgeCheck} />
        <Stat label="Store members" value={members[0]?.n ?? 0} icon={Users} />
        <Stat label="Customer records" value={records[0]?.n ?? 0} icon={FileText} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <h2 className="font-medium">Recent stores</h2>
            <Link href="/platform/stores" className="text-sm text-[var(--color-brand-600)] hover:underline">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Name</th>
                  <th className="th">Slug</th>
                  <th className="th">Status</th>
                  <th className="th">Created</th>
                </tr>
              </thead>
              <tbody>
                {recentStores.map((s) => (
                  <tr key={s.id} className="tr-hover">
                    <td className="td">
                      <Link
                        href={`/platform/stores/${s.id}`}
                        className="font-medium text-[var(--color-brand-700)] hover:underline"
                      >
                        {s.name}
                      </Link>
                    </td>
                    <td className="td font-mono text-xs text-[var(--color-ink-muted)]">{s.slug}</td>
                    <td className="td">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="td text-[var(--color-ink-muted)]">{formatDate(s.createdAt)}</td>
                  </tr>
                ))}
                {recentStores.length === 0 && (
                  <EmptyTableRow
                    colSpan={4}
                    icon={Store}
                    title="No stores yet"
                    hint="Create one from the Stores page."
                  />
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="mb-3 font-medium">Stores by status</h2>
            <ul className="space-y-2 text-sm">
              {Object.entries(statusCounts).map(([s, n]) => (
                <li key={s} className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <StatusBadge status={s} />
                  </span>
                  <span className="font-medium">{n}</span>
                </li>
              ))}
              {Object.keys(statusCounts).length === 0 && (
                <li className="text-[var(--color-ink-muted)]">No stores yet</li>
              )}
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-medium">Quick actions</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/platform/stores" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <Store className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Create or manage stores
                </Link>
              </li>
              <li>
                <Link href="/platform/records" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <FileSearch className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Privileged record lookup
                </Link>
              </li>
              <li>
                <Link href="/platform/audit-logs" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <ScrollText className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  View audit logs
                </Link>
              </li>
              <li>
                <Link href="/platform/setup-mfa" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <ShieldCheck className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Security &amp; MFA settings
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
