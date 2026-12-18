"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export function LogoutButton() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    setLoading(false);
    setConfirming(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <button
        className="btn btn-secondary btn-sm" title="Sign out"
        onClick={() => setConfirming(true)}
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden />
        Logout
      </button>
      <ConfirmDialog
        open={confirming}
        title="Sign out?"
        body="You will need to sign in again to access your workspace."
        confirmLabel="Sign out"
        busy={loading}
        onConfirm={logout}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
