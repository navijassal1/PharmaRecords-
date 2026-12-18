import { notFound } from "next/navigation";
import { ImageIcon } from "lucide-react";
import { requireTenantContext } from "@/lib/tenant";
import { findStoreRecord } from "@/lib/records";
import { decryptAadhaar } from "@/lib/encryption";
import { Field } from "@/components/Field";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { maskAadhaar, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ChemistRecordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await requireTenantContext();

  const r = await findStoreRecord(id, t.storeId, t.ctx.user.id);
  if (!r) notFound();
  const aadhaar = decryptAadhaar(r.customerReferenceCiphertext);
  const aadhaarMasked = aadhaar ? maskAadhaar(aadhaar) : "—";

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[
          { label: "Chemist", href: "/chemist" },
          { label: "My records", href: "/chemist/records" },
          { label: r.customerName },
        ]}
      />
      <div>
        <h1 className="page-title">{r.customerName}</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <dl className="space-y-3 text-sm">
            <Field label="Mobile" value={r.mobileNumber} />
            <Field label="Aadhaar number" value={aadhaarMasked} />
            <Field label="Description" value={r.description ?? "—"} />
            <Field label="Submitted" value={formatDateTime(r.createdAt)} />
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
        </div>
      </div>
    </div>
  );
}
