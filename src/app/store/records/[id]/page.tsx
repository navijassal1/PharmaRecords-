import { notFound } from "next/navigation";
import { ImageIcon } from "lucide-react";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { customerRecords, users } from "@/db/schema";
import { requireTenantContext } from "@/lib/tenant";
import { decryptAadhaar } from "@/lib/encryption";
import { RecordActions } from "./RecordActions";
import { Field } from "@/components/Field";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { maskAadhaar, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StoreRecordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await requireTenantContext({ roles: ["store_admin"] });

  const rows = await db
    .select({ r: customerRecords, creatorEmail: users.email })
    .from(customerRecords)
    .leftJoin(users, eq(customerRecords.createdBy, users.id))
    .where(
      and(
        eq(customerRecords.id, id),
        eq(customerRecords.storeId, t.storeId),
        isNull(customerRecords.deletedAt),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) notFound();
  const r = row.r;

  const customerReference = decryptAadhaar(r.customerReferenceCiphertext);

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[
          { label: "Store", href: "/store" },
          { label: "Records", href: "/store/records" },
          { label: r.customerName },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">{r.customerName}</h1>
        <RecordActions recordId={r.id} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-4 font-medium">Details</h2>
          <dl className="space-y-3 text-sm">
            <Field label="Mobile" value={r.mobileNumber} />
            <Field label="Aadhaar number" value={customerReference ? maskAadhaar(customerReference) : "—"} />
            <Field label="Description" value={r.description ?? "—"} />
            <Field label="Created by" value={row.creatorEmail ?? r.createdBy} />
            <Field label="Created" value={formatDateTime(r.createdAt)} />
            <Field label="Updated" value={formatDateTime(r.updatedAt)} />
          </dl>
        </div>
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 font-medium">
            <ImageIcon className="h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
            Bill image
          </h2>
          <a href={`/api/uploads/${r.id}`} target="_blank" rel="noreferrer" title="Open full-size bill image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/uploads/${r.id}`}
              alt={`Bill for ${r.customerName}`}
              className="max-h-[32rem] cursor-zoom-in rounded-md border object-contain transition hover:opacity-90"
            />
          </a>
          <p className="mt-2 text-xs text-[var(--color-ink-muted)]">
            Delivered through authenticated, record-level authorization.
          </p>
        </div>
      </div>
    </div>
  );
}

