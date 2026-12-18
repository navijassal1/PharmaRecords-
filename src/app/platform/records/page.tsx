"use client";

import { useState } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export default function PlatformRecordsPage() {
  const [storeId, setStoreId] = useState("");
  const [recordId, setRecordId] = useState("");
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await fetch(
      `/api/platform/records/${recordId}?storeId=${encodeURIComponent(storeId)}&reason=${encodeURIComponent(reason)}`,
    );
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Lookup failed");
      return;
    }
    setResult(data.record);
  }

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Platform", href: "/platform" }, { label: "Record lookup" }]} />
      <div>
        <h1 className="page-title">Privileged record lookup</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          Cross-store record access requires a reason and is written to the platform audit log.
        </p>
      </div>
      <form onSubmit={onSubmit} className="card p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            placeholder="Store ID (UUID)"
            required
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            className="input font-mono text-sm"
          />
          <input
            placeholder="Record ID (UUID)"
            required
            value={recordId}
            onChange={(e) => setRecordId(e.target.value)}
            className="input font-mono text-sm"
          />
        </div>
        <textarea
          placeholder="Reason for access (min 5 chars) — audited"
          required
          minLength={5}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="mt-3 w-full input"
          rows={2}
        />
        {error && <p className="mt-3 alert-error">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="mt-4 btn btn-primary"
        >
          {loading ? "Looking up…" : "View record"}
        </button>
      </form>
      {result && (
        <div className="card p-6">
          <h2 className="mb-3 font-medium">Record</h2>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            {Object.entries(result).map(([k, v]) => (
              <div key={k}>
                <dt className="text-[var(--color-ink-muted)]">{k}</dt>
                <dd>{v == null ? "—" : String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
