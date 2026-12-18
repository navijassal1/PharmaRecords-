"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";
import { useRouter } from "next/navigation";

export default function NewRecordPage() {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const bill = fd.get("bill");
    if (!(bill instanceof File) || bill.size === 0) {
      setError("Bill image is required");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/records", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Submission failed");
      toast("error", data.error ?? "Submission failed");
      return;
    }
    toast("success", "Record submitted successfully");
    router.push(`/chemist/records/${data.id}`);
    router.refresh();
  }

  return (
    <div className="max-w-xl">
      <h1 className="page-title">Submit new record</h1>
      <p className="page-subtitle">Enter customer details and attach the bill image.</p>

      <form onSubmit={onSubmit} className="card mt-5 space-y-4 p-5">
        <div>
          <label className="label" htmlFor="customerName">
            Customer name
          </label>
          <input
            id="customerName"
            name="customerName"
            required
            maxLength={150}
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="mobileNumber">
            Mobile number
          </label>
          <input
            id="mobileNumber"
            name="mobileNumber"
            required
            maxLength={20}
            inputMode="tel"
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="aadhaarNumber">
            Aadhaar number
          </label>
          <input
            id="aadhaarNumber"
            name="aadhaarNumber"
            required
            inputMode="numeric"
            pattern="[0-9 ]{12,14}"
            maxLength={14}
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="description">
            Description <span className="font-normal text-[var(--color-ink-muted)]">(optional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            maxLength={2000}
            rows={3}
            className="input"
          />
        </div>

        <div>
          <label className="label" htmlFor="bill">
            Bill image
          </label>
          <input
            id="bill"
            name="bill"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="input"
          />
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            JPEG, PNG or WebP · max 5 MB
          </p>
        </div>

        {error && <p className="alert-error">{error}</p>}

        <div className="flex justify-end gap-2 border-t border-[var(--color-line)] pt-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="btn btn-secondary"
            title="Discard and go back"
          >
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn btn-primary" title="Submit this record">
            {loading ? "Submitting…" : "Submit record"}
          </button>
        </div>
      </form>
    </div>
  );
}
