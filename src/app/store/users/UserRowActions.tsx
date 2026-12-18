"use client";

import { useState } from "react";
import { Link2, Pill, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { useToast } from "@/components/toast";
import { SetupLinkModal } from "@/components/SetupLinkModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useRouter } from "next/navigation";

export function UserRowActions({
  memberId,
  status,
  role,
}: {
  memberId: string;
  status: string;
  role: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [setupLink, setSetupLink] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [confirmDisable, setConfirmDisable] = useState(false);

  async function update(body: Record<string, unknown>) {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/store/users/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Failed");
      toast("error", data.error ?? "Failed");
      return;
    }
    toast("success", "User updated");
    router.refresh();
  }

  async function resendSetup() {
    setResending(true);
    setError(null);
    setSetupLink(null);
    const res = await fetch(`/api/store/users/${memberId}/resend-setup`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setResending(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to generate link");
      toast("error", data.error ?? "Failed to generate link");
      return;
    }
    const link = `${window.location.origin}/setup-password?token=${data.setupToken}`;
    setSetupLink(link);
    setShowLink(true);
    toast("success", "Setup link generated — share it with the user");
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {status === "invited" && (
          <button
            disabled={resending || loading}
            onClick={() => (setupLink ? setShowLink(true) : resendSetup())}
            title="Show the one-time password setup link"
            className="btn btn-secondary btn-sm"
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden />
            {resending ? "Generating…" : setupLink ? "Show link" : "Setup link"}
          </button>
        )}
        {status !== "disabled" ? (
          <button
            disabled={loading}
            title="Revoke this user's access"
            onClick={() => setConfirmDisable(true)}
            className="btn btn-danger btn-sm"
          >
            <UserX className="h-3.5 w-3.5" aria-hidden />
            Disable
          </button>
        ) : (
          <button
            disabled={loading}
            title="Restore this user's access"
            onClick={() => update({ status: "active" })}
            className="btn btn-secondary btn-sm"
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden />
            Enable
          </button>
        )}
        {role === "chemist" ? (
          <button
            disabled={loading}
            title="Grant store admin permissions"
            onClick={() => update({ role: "store_admin" })}
            className="btn btn-secondary btn-sm"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Make admin
          </button>
        ) : (
          <button
            disabled={loading}
            title="Reduce to chemist permissions"
            onClick={() => update({ role: "chemist" })}
            className="btn btn-secondary btn-sm"
          >
            <Pill className="h-3.5 w-3.5" aria-hidden />
            Make chemist
          </button>
        )}
      </div>
      {setupLink && showLink && (
        <SetupLinkModal
          link={setupLink}
          onClose={() => setShowLink(false)}
          onNewLink={resendSetup}
          busy={resending}
        />
      )}
      {error && <p className="mt-1 alert-error">{error}</p>}
      <ConfirmDialog
        open={confirmDisable}
        title="Disable this user?"
        body="They will immediately lose access to this store and their active session here will be revoked."
        confirmLabel="Disable user"
        danger
        busy={loading}
        onConfirm={() => {
          setConfirmDisable(false);
          update({ status: "disabled" });
        }}
        onClose={() => setConfirmDisable(false)}
      />
    </div>
  );
}
