"use client";

import { useState } from "react";
import { Archive, CircleCheck, PauseCircle } from "lucide-react";
import { useToast } from "@/components/toast";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useRouter } from "next/navigation";

const NEXT: Record<string, { label: string; status: string; cls: string; hint: string }[]> = {
  active: [
    {
      label: "Suspend",
      status: "suspended",
      cls: "btn-danger",
      hint: "Blocks all member access on this store and revokes their sessions here",
    },
  ],
  pending: [
    { label: "Activate", status: "active", cls: "btn-success", hint: "Allow store members to sign in and use the portal" },
    { label: "Close", status: "closed", cls: "btn-secondary", hint: "Permanently close this store — cannot be reopened" },
  ],
  suspended: [
    { label: "Reactivate", status: "active", cls: "btn-success", hint: "Restore member access to this store" },
    { label: "Close", status: "closed", cls: "btn-secondary", hint: "Permanently close this store — cannot be reopened" },
  ],
  closed: [],
};

export function StatusControls({ storeId, current }: { storeId: string; current: string }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [pending, setPending] = useState<(typeof NEXT)[string][number] | null>(null);
  const actions = NEXT[current] ?? [];

  async function setStatus(status: string) {
    setLoading(status);
    setError(null);
    const res = await fetch(`/api/platform/stores/${storeId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(null);
    if (!res.ok) {
      setError(data.error ?? "Failed");
      toast("error", data.error ?? "Failed");
      return;
    }
    toast("success", `Store ${status}`);
    router.refresh();
  }

  if (actions.length === 0) return <p className="text-sm text-[var(--color-ink-muted)]">This store is closed.</p>;
  return (
    <div className="flex items-center gap-2">
      {actions.map((a) => (
        <button
          key={a.status}
          disabled={loading !== null}
          onClick={() => setPending(a)}
          title={a.hint}
          className={`btn ${a.cls}`}
        >
          {a.status === "active" ? (
            <CircleCheck className="h-4 w-4" aria-hidden />
          ) : a.status === "suspended" ? (
            <PauseCircle className="h-4 w-4" aria-hidden />
          ) : (
            <Archive className="h-4 w-4" aria-hidden />
          )}
          {loading === a.status ? "…" : a.label}
        </button>
      ))}
      {error && <span className="alert-error">{error}</span>}
      <ConfirmDialog
        open={pending !== null}
        title={pending ? `${pending.label} this store?` : ""}
        body={pending?.hint}
        confirmLabel={pending?.label ?? "Confirm"}
        danger={pending?.status === "suspended" || pending?.status === "closed"}
        busy={loading !== null}
        onConfirm={() => {
          const status = pending?.status;
          setPending(null);
          if (status) setStatus(status);
        }}
        onClose={() => setPending(null)}
      />
    </div>
  );
}
