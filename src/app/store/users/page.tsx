import { db } from "@/db";
import { storeMembers, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Users } from "lucide-react";
import { requireTenantContext } from "@/lib/tenant";
import { AddUserForm } from "./AddUserForm";
import { UserRowActions } from "./UserRowActions";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyTableRow } from "@/components/EmptyTableRow";

export const dynamic = "force-dynamic";

export default async function StoreUsersPage() {
  const t = await requireTenantContext({ roles: ["store_admin"] });
  const rows = await db
    .select({ member: storeMembers, user: users })
    .from(storeMembers)
    .innerJoin(users, eq(storeMembers.userId, users.id))
    .where(eq(storeMembers.storeId, t.storeId));

  const seatsUsed = rows.filter((r) => r.member.status !== "disabled").length;
  const seatLimit = t.store.memberLimit;
  const seatsFull = seatLimit != null && seatsUsed >= seatLimit;

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Store", href: "/store" }, { label: "Users" }]} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Store users</h1>
          <p className="page-subtitle">Chemists and store admins who can access {t.store.name}</p>
        </div>
        <span
          className={`badge ${seatsFull ? "badge-red" : seatLimit != null && seatsUsed === seatLimit - 1 ? "badge-amber" : "badge-gray"}`}
          title={seatLimit == null ? "Unlimited member seats" : "Member seats used / limit"}
        >
          {seatsUsed} / {seatLimit ?? "∞"} seats
        </span>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(300px,380px)_1fr]">
        <AddUserForm />
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Email</th>
                  <th className="th">Role</th>
                  <th className="th">Status</th>
                  <th className="th">Added</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.member.id} className="tr-hover">
                    <td className="td font-medium">{r.user.email}</td>
                    <td className="td capitalize">{r.member.role.replace("_", " ")}</td>
                    <td className="td">
                      <StatusBadge status={r.member.status} />
                    </td>
                    <td className="td text-[var(--color-ink-muted)]">{formatDate(r.member.createdAt)}</td>
                    <td className="td">
                      <UserRowActions memberId={r.member.id} status={r.member.status} role={r.member.role} />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <EmptyTableRow
                    colSpan={5}
                    icon={Users}
                    title="No users yet"
                    hint="Add your first chemist or store admin using the form."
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
