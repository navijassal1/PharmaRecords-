import { db } from "@/db";
import { medicalStores, storeMembers } from "@/db/schema";
import { count, desc, ne } from "drizzle-orm";
import { Store } from "lucide-react";
import Link from "next/link";
import { CreateStoreForm } from "./CreateStoreForm";
import { LimitEditor } from "./LimitEditor";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyTableRow } from "@/components/EmptyTableRow";

export const dynamic = "force-dynamic";

export default async function StoresPage() {
  const stores = await db.select().from(medicalStores).orderBy(desc(medicalStores.createdAt));
  const memberCounts = await db
    .select({ storeId: storeMembers.storeId, n: count() })
    .from(storeMembers)
    .where(ne(storeMembers.status, "disabled"))
    .groupBy(storeMembers.storeId);
  const countMap = new Map(memberCounts.map((m) => [m.storeId, m.n]));

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Platform", href: "/platform" }, { label: "Stores" }]} />
      <div>
        <h1 className="page-title">Medical stores</h1>
        <p className="page-subtitle">All tenant stores on the platform</p>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(300px,400px)_1fr]">
        <CreateStoreForm />
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Name</th>
                  <th className="th">Slug</th>
                  <th className="th">Status</th>
                  <th className="th">Seats</th>
                  <th className="th">Created</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => (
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
                    <td className="td">
                      <LimitEditor
                        storeId={s.id}
                        used={countMap.get(s.id) ?? 0}
                        limit={s.memberLimit}
                      />
                    </td>
                    <td className="td text-[var(--color-ink-muted)]">{formatDate(s.createdAt)}</td>
                  </tr>
                ))}
                {stores.length === 0 && (
                  <EmptyTableRow
                    colSpan={5}
                    icon={Store}
                    title="No stores yet"
                    hint="Create the first medical store using the form."
                  />
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

