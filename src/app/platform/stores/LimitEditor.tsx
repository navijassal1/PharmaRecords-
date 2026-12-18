"use client";

import { useState } from "react";
import { Infinity as InfinityIcon, Minus, Plus } from "lucide-react";
import { useToast } from "@/components/toast";
import { useRouter } from "next/navigation";

export function LimitEditor({
  storeId,
  used,
  limit,
}: {
  storeId: string;
  used: number;
  limit: number | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const overLimit = limit != null && used > limit;
  const full = limit != null && used >= limit;
  // Can't shrink below seats already taken — disable members first instead.
  const minLimit = Math.max(1, used);

  async function setLimit(next: number | null) {
    if (next !== null && (next < minLimit || next > 10000)) {
      toast("error", `Limit must be between ${minLimit} and 10000`);
      return;
    }
    setSaving(true);
    const res = await fetch(`/api/platform/stores/${storeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberLimit: next }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      toast("error", data.error ?? "Failed to update limit");
      return;
    }
    toast("success", next === null ? "Member limit removed (unlimited)" : `Member limit set to ${next}`);
    router.refresh();
  }

  const btn =
    "flex h-6 w-6 items-center justify-center rounded-md border border-[var(--color-line)] text-[var(--color-ink-muted)] transition hover:border-[var(--color-brand-400)] hover:bg-[var(--color-brand-50)] hover:text-[var(--color-brand-600)] disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={saving || limit == null || limit <= minLimit}
        onClick={() => setLimit((limit ?? minLimit) - 1)}
        title={limit == null ? "Unlimited — set a number first" : `Decrease to ${limit - 1}`}
        aria-label="Decrease member limit"
        className={btn}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden />
      </button>
      <span
        className={`min-w-14 text-center font-mono text-xs ${
          overLimit ? "font-semibold text-red-600" : full ? "font-semibold text-amber-600" : "text-[var(--color-ink)]"
        }`}
        title={limit == null ? "Unlimited member seats" : `${used} of ${limit} seats used`}
      >
        {used} / {limit ?? "∞"}
      </span>
      <button
        type="button"
        disabled={saving || limit != null && limit >= 10000}
        onClick={() => setLimit(limit == null ? minLimit : limit + 1)}
        title={limit == null ? `Set limit to ${minLimit}` : `Increase to ${limit + 1}`}
        aria-label="Increase member limit"
        className={btn}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden />
      </button>
      <button
        type="button"
        disabled={saving || limit == null}
        onClick={() => setLimit(null)}
        title={limit == null ? "Already unlimited" : "Remove limit (unlimited)"}
        aria-label="Toggle unlimited member seats"
        className={`${btn} ${limit == null ? "border-[var(--color-brand-400)] bg-[var(--color-brand-50)] text-[var(--color-brand-600)]" : ""}`}
      >
        <InfinityIcon className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}
