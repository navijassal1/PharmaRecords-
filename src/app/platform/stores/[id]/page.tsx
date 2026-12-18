import { notFound } from "next/navigation";
import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { medicalStores, storeMembers, users } from "@/db/schema";
import { StatusBadge } from "@/components/StatusBadge";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StatusControls } from "./StatusControls";
import { InvitedMembers } from "./InvitedMembers";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StoreDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const rows = await db.select().from(medicalStores).where(eq(medicalStores.id, id)).limit(1);
  const store = rows[0];
  if (!store) notFound();

  const [invited, seatRows] = await Promise.all([
    db
      .select({ userId: users.id, email: users.email, role: storeMembers.role })
      .from(storeMembers)
      .innerJoin(users, eq(storeMembers.userId, users.id))
      .where(and(eq(storeMembers.storeId, id), eq(storeMembers.status, "invited"))),
    db
      .select({ n: count() })
      .from(storeMembers)
      .where(and(eq(storeMembers.storeId, id), ne(storeMembers.status, "disabled"))),
  ]);
  const seatsUsed = Number(seatRows[0]?.n ?? 0);

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[
          { label: "Platform", href: "/platform" },
          { label: "Stores", href: "/platform/stores" },
          { label: store.name },
        ]}
      />
      <div>
        <h1 className="page-title">{store.name}</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          {store.slug} · <StatusBadge status={store.status} />
        </p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 font-medium">Store status</h2>
          <StatusControls storeId={store.id} current={store.status} />
          <p className="mt-3 text-xs text-[var(--color-ink-muted)]">
            Suspending or closing a store immediately denies all member API access and revokes sessions.
          </p>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-medium">Store info</h2>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[var(--color-ink-muted)]">Slug</dt>
              <dd className="font-mono text-xs">{store.slug}</dd>
            </div>
            <div>
              <dt className="text-[var(--color-ink-muted)]">Member limit</dt>
              <dd>
                {store.memberLimit == null
                  ? "Unlimited"
                  : `${seatsUsed} / ${store.memberLimit} seats used`}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-ink-muted)]">Created</dt>
              <dd>{formatDate(store.createdAt)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-1 font-medium">Pending invitations</h2>
        <p className="mb-3 text-xs text-[var(--color-ink-muted)]">
          Members who haven&apos;t set a password yet. Regenerating invalidates older links.
        </p>
        <InvitedMembers users={invited} />
      </div>
    </div>
  );
}
