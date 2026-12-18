import { db } from "@/db";
import { cloudinaryConfigs, customerRecords, storeMembers, users } from "@/db/schema";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { requireTenantContext } from "@/lib/tenant";
import { recordScope } from "@/lib/records";
import Link from "next/link";
import {
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  Cloud,
  ListChecks,
  Search,
  Users,
} from "lucide-react";
import { Stat } from "@/components/Stat";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyTableRow } from "@/components/EmptyTableRow";
import { formatDate, daysAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StoreDashboard() {
  const t = await requireTenantContext({ roles: ["store_admin"] });
  const since7 = daysAgo(7);
  const since1 = daysAgo(1);

  const [total, week, today, members, recent, storage] = await Promise.all([
    db
      .select({ n: count() })
      .from(customerRecords)
      .where(recordScope(t.storeId)),
    db
      .select({ n: count() })
      .from(customerRecords)
      .where(
        and(recordScope(t.storeId), gte(customerRecords.createdAt, since7)),
      ),
    db
      .select({ n: count() })
      .from(customerRecords)
      .where(
        and(recordScope(t.storeId), gte(customerRecords.createdAt, since1)),
      ),
    db.select({ n: count() }).from(storeMembers).where(eq(storeMembers.storeId, t.storeId)),
    db
      .select({ r: customerRecords, creatorEmail: users.email })
      .from(customerRecords)
      .leftJoin(users, eq(customerRecords.createdBy, users.id))
      .where(recordScope(t.storeId))
      .orderBy(desc(customerRecords.createdAt))
      .limit(8),
    db
      .select({ status: cloudinaryConfigs.status })
      .from(cloudinaryConfigs)
      .where(eq(cloudinaryConfigs.storeId, t.storeId))
      .limit(1),
  ]);

  const storageStatus = storage[0]?.status ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">{t.store.name}</h1>
          <p className="page-subtitle">Store admin dashboard</p>
        </div>
        <div className="flex gap-2">
          <Link href="/store/records" className="btn btn-primary">
            <ListChecks className="h-4 w-4" aria-hidden />
            View all records
          </Link>
          <Link href="/store/users" className="btn btn-secondary">
            <Users className="h-4 w-4" aria-hidden />
            Manage users
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total records" value={total[0]?.n ?? 0} icon={ClipboardList} />
        <Stat label="Last 7 days" value={week[0]?.n ?? 0} icon={CalendarDays} />
        <Stat label="Today" value={today[0]?.n ?? 0} icon={CalendarCheck} />
        <Stat label="Store members" value={members[0]?.n ?? 0} icon={Users} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <h2 className="font-medium">Recent records</h2>
            <Link href="/store/records" className="text-sm text-[var(--color-brand-600)] hover:underline">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Customer</th>
                  <th className="th">Mobile</th>
                  <th className="th">Created by</th>
                  <th className="th">Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(({ r, creatorEmail }) => (
                  <tr key={r.id} className="tr-hover">
                    <td className="td">
                      <Link
                        href={`/store/records/${r.id}`}
                        className="font-medium text-[var(--color-brand-700)] hover:underline"
                      >
                        {r.customerName}
                      </Link>
                    </td>
                    <td className="td">{r.mobileNumber}</td>
                    <td className="td text-[var(--color-ink-muted)]">{creatorEmail ?? "—"}</td>
                    <td className="td text-[var(--color-ink-muted)]">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <EmptyTableRow
                    colSpan={4}
                    icon={ClipboardList}
                    title="No records yet"
                    hint="Records submitted by chemists will appear here."
                  />
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="mb-3 font-medium">Storage</h2>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--color-ink-muted)]">Cloudinary</span>
              <StatusBadge status={storageStatus ?? "not_configured"} />
            </div>
            <Link
              href="/store/settings/storage"
              className="mt-3 inline-block text-sm text-[var(--color-brand-600)] hover:underline"
            >
              {storageStatus === "active" ? "View usage & settings →" : "Configure storage →"}
            </Link>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-medium">Quick actions</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/store/records" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <Search className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Search &amp; filter all records
                </Link>
              </li>
              <li>
                <Link href="/store/users" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <Users className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Add chemists or admins
                </Link>
              </li>
              <li>
                <Link href="/store/settings/storage" className="inline-flex items-center gap-2 text-[var(--color-brand-700)] hover:underline">
                  <Cloud className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
                  Check Cloudinary usage
                </Link>
              </li>
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-medium">Store info</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--color-ink-muted)]">Name</dt>
                <dd>{t.store.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--color-ink-muted)]">Slug</dt>
                <dd className="font-mono text-xs">{t.store.slug}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--color-ink-muted)]">Status</dt>
                <dd>
                  <StatusBadge status={t.store.status} />
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
