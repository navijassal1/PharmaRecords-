"use client";

import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { useToast } from "@/components/toast";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useRouter } from "next/navigation";

export function RecordActions({ recordId }: { recordId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    customerName: "",
    mobileNumber: "",
    aadhaarNumber: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function startEdit() {
    setMode("edit");
    const res = await fetch(`/api/records/${recordId}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.record) {
      setForm({
        customerName: data.record.customerName ?? "",
        mobileNumber: data.record.mobileNumber ?? "",
        aadhaarNumber: data.record.aadhaarNumber ?? "",
        description: data.record.description ?? "",
      });
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/records/${recordId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: form.customerName,
        mobileNumber: form.mobileNumber,
        aadhaarNumber: form.aadhaarNumber || undefined,
        description: form.description || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Update failed");
      toast("error", data.error ?? "Update failed");
      return;
    }
    toast("success", "Record updated");
    setMode("view");
    router.refresh();
  }

  async function remove() {
    setConfirmDelete(false);
    const res = await fetch(`/api/records/${recordId}`, { method: "DELETE" });
    if (res.ok) {
      toast("success", "Record deleted");
      router.push("/store/records");
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Delete failed");
      toast("error", d.error ?? "Delete failed");
    }
  }

  if (mode === "edit") {
    return (
      <form onSubmit={save} className="card w-full max-w-xl p-6">
        <h2 className="mb-4 font-medium">Edit record</h2>
        <div className="grid gap-3">
          <div>
            <label className="label" htmlFor="edit-customer-name">Customer name</label>
            <input
              id="edit-customer-name"
              required
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="edit-mobile">Mobile number</label>
            <input
              id="edit-mobile"
              required
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="edit-aadhaar">Aadhaar number</label>
            <input
              id="edit-aadhaar"
              placeholder="12 digits — leave blank to keep current"
              value={form.aadhaarNumber}
              onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="edit-description">Description</label>
            <textarea
              id="edit-description"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input"
            />
          </div>
        </div>
        {error && <p className="mt-3 alert-error">{error}</p>}
        <div className="mt-4 flex gap-2">
          <button type="submit" disabled={loading} className="btn btn-primary" title="Save changes">
            <Check className="h-4 w-4" aria-hidden />
            {loading ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={() => setMode("view")} className="btn btn-secondary" title="Discard changes">
            <X className="h-4 w-4" aria-hidden />
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button onClick={startEdit} className="btn btn-secondary" title="Edit customer details">
          <Pencil className="h-4 w-4" aria-hidden />
          Edit
        </button>
        <button onClick={() => setConfirmDelete(true)} className="btn btn-danger" title="Soft-delete this record">
          <Trash2 className="h-4 w-4" aria-hidden />
          Delete
        </button>
      </div>
      {error && <p className="alert-error">{error}</p>}
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this record?"
        body="The record will be hidden from all listings and cannot be viewed. This action is audited."
        confirmLabel="Delete record"
        danger
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}
