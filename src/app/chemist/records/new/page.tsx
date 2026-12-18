"use client";

import { useRef, useState } from "react";
import { CreditCard, FileText, FileUp, ImagePlus, Phone, Send, User, X } from "lucide-react";
import { useToast } from "@/components/toast";
import { useRouter } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";

const ACCEPTED = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;

export default function NewRecordPage() {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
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

  function pickFile(file: File | null) {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError("Bill image must be 5 MB or smaller");
      return;
    }
    setError(null);
    const dt = new DataTransfer();
    dt.items.add(file);
    if (fileRef.current) fileRef.current.files = dt.files;
    setFileName(file.name);
  }

  return (
    <div className="max-w-4xl">
      <Breadcrumbs
        items={[
          { label: "Chemist", href: "/chemist" },
          { label: "My records", href: "/chemist/records" },
          { label: "New record" },
        ]}
      />
      <div className="mb-5">
        <h1 className="page-title">Submit new record</h1>
        <p className="page-subtitle">Enter customer details and attach the bill image.</p>
      </div>

      <form onSubmit={onSubmit} className="card grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2">
        <div>
          <label className="label flex items-center gap-1.5" htmlFor="customerName">
            <User className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden />
            Customer name <span className="text-red-500">*</span>
          </label>
          <input
            id="customerName"
            name="customerName"
            required
            maxLength={150}
            placeholder="Full name"
            className="input"
          />
        </div>
        <div>
          <label className="label flex items-center gap-1.5" htmlFor="mobileNumber">
            <Phone className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden />
            Mobile number <span className="text-red-500">*</span>
          </label>
          <input
            id="mobileNumber"
            name="mobileNumber"
            required
            maxLength={20}
            inputMode="tel"
            placeholder="+91 …"
            className="input"
          />
        </div>

        <div>
          <label className="label flex items-center gap-1.5" htmlFor="aadhaarNumber">
            <CreditCard className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden />
            Aadhaar number <span className="text-red-500">*</span>
          </label>
          <input
            id="aadhaarNumber"
            name="aadhaarNumber"
            required
            inputMode="numeric"
            pattern="[0-9 ]{12,14}"
            maxLength={14}
            placeholder="XXXX XXXX XXXX"
            className="input font-mono tracking-wider"
          />
        </div>
        <div>
          <label className="label flex items-center gap-1.5" htmlFor="description">
            <FileText className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden />
            Description <span className="font-normal text-[var(--color-ink-muted)]">(optional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            maxLength={2000}
            rows={2}
            placeholder="Medicines sold, prescription notes…"
            className="input"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="label flex items-center gap-1.5" htmlFor="bill">
            <ImagePlus className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden />
            Bill image <span className="text-red-500">*</span>
            <span className="font-normal text-[var(--color-ink-muted)]">JPEG, PNG or WebP · max 5 MB</span>
          </label>
          <input
            ref={fileRef}
            id="bill"
            name="bill"
            type="file"
            accept={ACCEPTED}
            required
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
          <div
            role="button"
            tabIndex={0}
            aria-label="Choose bill image"
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pickFile(e.dataTransfer.files?.[0] ?? null);
            }}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed px-4 py-5 text-sm transition ${
              dragOver
                ? "border-[var(--color-brand-500)] bg-[var(--color-brand-50)]"
                : "border-[var(--color-line)] hover:border-[var(--color-brand-400)] hover:bg-[var(--color-surface)]"
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
              <FileUp className="h-5 w-5" aria-hidden />
            </div>
            {fileName ? (
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-[var(--color-ink)]">{fileName}</p>
                <p className="text-xs text-[var(--color-ink-muted)]">Click or drop to replace</p>
              </div>
            ) : (
              <div>
                <p className="font-medium text-[var(--color-ink)]">Click to upload or drag &amp; drop</p>
                <p className="text-xs text-[var(--color-ink-muted)]">Bill photo or scan</p>
              </div>
            )}
            {fileName && (
              <button
                type="button"
                title="Remove file"
                aria-label="Remove file"
                onClick={(e) => {
                  e.stopPropagation();
                  if (fileRef.current) fileRef.current.value = "";
                  setFileName(null);
                }}
                className="rounded-md p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-line)] hover:text-[var(--color-ink)]"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        </div>

        {error && <p className="alert-error sm:col-span-2">{error}</p>}

        <div className="flex items-center justify-end gap-2 border-t border-[var(--color-line)] pt-4 sm:col-span-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="btn btn-secondary"
            title="Discard and go back"
          >
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn btn-primary" title="Submit this record">
            <Send className="h-4 w-4" aria-hidden />
            {loading ? "Submitting…" : "Submit record"}
          </button>
        </div>
      </form>
    </div>
  );
}
