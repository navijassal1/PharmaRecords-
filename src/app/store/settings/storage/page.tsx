import { db } from "@/db";
import { cloudinaryConfigs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireTenantContext } from "@/lib/tenant";
import { StorageForm } from "./StorageForm";
import { cloudinaryProvider } from "@/lib/cloudinary/provider";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic";

export default async function StorageSettingsPage() {
  const t = await requireTenantContext({ roles: ["store_admin"] });
  const rows = await db
    .select()
    .from(cloudinaryConfigs)
    .where(eq(cloudinaryConfigs.storeId, t.storeId))
    .limit(1);
  const cfg = rows[0];
  const usage = cfg ? await cloudinaryProvider.getUsage(t.storeId) : null;

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Store", href: "/store" }, { label: "Storage settings" }]} />
      <div>
        <h1 className="page-title">Storage settings</h1>
        <p className="page-subtitle">
          Per-store Cloudinary account. The API secret is encrypted at rest and never
          returned to the browser.
        </p>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {usage && <UsageCard usage={usage} />}
        <StorageForm
          initial={
            cfg
              ? {
                  cloudName: cfg.cloudName,
                  apiKey: cfg.apiKey,
                  status: cfg.status,
                  verifiedAt: cfg.verifiedAt?.toISOString() ?? null,
                }
              : null
          }
        />
      </div>
    </div>
  );
}

function UsageCard({ usage }: { usage: import("@/lib/cloudinary/provider").CloudinaryUsage }) {
  const rows: { label: string; u: { used: number; limit: number } | null; unit: string }[] = [
    { label: "Storage", u: usage.storage, unit: "GB" },
    { label: "Bandwidth", u: usage.bandwidth, unit: "GB" },
    { label: "Requests", u: usage.requests, unit: "" },
    { label: "Derived requests", u: usage.derivedRequests, unit: "" },
  ];
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-medium text-[var(--color-ink)]">Cloudinary usage</h2>
        <span className="badge badge-gray capitalize">{usage.plan} plan</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {rows.map(({ label, u, unit }) => {
          const pct = u && u.limit > 0 ? Math.min(100, (u.used / u.limit) * 100) : null;
          return (
            <div key={label}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-[var(--color-ink-muted)]">{label}</span>
                <span className="font-medium text-[var(--color-ink)]">
                  {u ? `${u.used.toLocaleString()} / ${u.limit.toLocaleString()}${unit ? ` ${unit}` : ""}` : "—"}
                </span>
              </div>
              {pct !== null && (
                <div className="h-2 overflow-hidden rounded-full bg-[var(--color-line)]">
                  <div
                    className={`h-full rounded-full ${pct > 90 ? "usage-danger" : pct > 70 ? "usage-warn" : "bg-[var(--color-brand-500)]"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-[var(--color-ink-muted)]">
        Resets monthly per Cloudinary billing cycle. Full details:{" "}
        <a
          href="https://console.cloudinary.com/usage"
          target="_blank"
          rel="noreferrer"
          className="text-[var(--color-brand-600)] hover:underline"
        >
          Cloudinary console → Usage
        </a>
      </p>
    </div>
  );
}
