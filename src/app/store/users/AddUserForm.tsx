"use client";

import { useState } from "react";
import { Link2, UserPlus } from "lucide-react";
import { useToast } from "@/components/toast";
import { SetupLinkModal } from "@/components/SetupLinkModal";
import { useRouter } from "next/navigation";

export function AddUserForm() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"store_admin" | "chemist">("chemist");
  const [error, setError] = useState<string | null>(null);
  const [setupLink, setSetupLink] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSetupLink(null);
    setShowLink(false);
    setMemberId(null);
    const res = await fetch("/api/store/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to add user");
      toast("error", data.error ?? "Failed to add user");
      return;
    }
    toast("success", data.member?.status === "active" ? "User added" : "User added — share the setup link");
    if (data.member?.id) setMemberId(data.member.id);
    if (data.setupToken) {
      setSetupLink(`${window.location.origin}/setup-password?token=${data.setupToken}`);
      setShowLink(true);
    }
    setEmail("");
    router.refresh();
  }

  async function regenerateLink() {
    if (!memberId) return;
    setRegenerating(true);
    const res = await fetch(`/api/store/users/${memberId}/resend-setup`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setRegenerating(false);
    if (!res.ok) {
      toast("error", data.error ?? "Failed to create new link");
      return;
    }
    setSetupLink(`${window.location.origin}/setup-password?token=${data.setupToken}`);
    toast("success", "New link created — previous link is now invalid");
  }

  return (
    <form onSubmit={onSubmit} className="card p-6">
      <h2 className="mb-4 font-medium">Add user</h2>
      <div className="grid gap-3">
        <div>
          <label className="label" htmlFor="new-user-email">Email</label>
          <input
            id="new-user-email"
            type="email"
            required
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="new-user-role">Role</label>
          <select
            id="new-user-role"
            value={role}
            onChange={(e) => setRole(e.target.value as "store_admin" | "chemist")}
            className="input select"
          >
            <option value="chemist">Chemist</option>
            <option value="store_admin">Store Admin</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
        >
          <UserPlus className="h-4 w-4" aria-hidden />
          {loading ? "Adding…" : "Add user"}
        </button>
      </div>
      {error && <p className="mt-3 alert-error">{error}</p>}
      {setupLink && (
        <div className="alert-warn mt-3 flex items-center justify-between gap-2">
          <span>User added — share the one-time setup link to let them set a password.</span>
          <button
            type="button"
            onClick={() => setShowLink(true)}
            className="btn btn-secondary btn-sm shrink-0"
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden />
            Show link
          </button>
        </div>
      )}
      {setupLink && showLink && (
        <SetupLinkModal
          link={setupLink}
          onClose={() => setShowLink(false)}
          onNewLink={memberId ? regenerateLink : undefined}
          busy={regenerating}
        />
      )}
    </form>
  );
}
