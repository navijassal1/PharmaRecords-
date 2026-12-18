"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";
import { Link2 } from "lucide-react";
import { SetupLinkModal } from "@/components/SetupLinkModal";

interface InvitedUser {
  userId: string;
  email: string;
  role: string;
}

export function InvitedMembers({ users }: { users: InvitedUser[] }) {
  const toast = useToast();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const activeLink = activeUserId ? links[activeUserId] : null;

  async function resend(userId: string) {
    setLoadingId(userId);
    const res = await fetch("/api/platform/users/setup-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const data = await res.json().catch(() => ({}));
    setLoadingId(null);
    if (!res.ok) {
      toast("error", data.error ?? "Failed to generate link");
      return;
    }
    const link = `${window.location.origin}/setup-password?token=${data.setupToken}`;
    setLinks((l) => ({ ...l, [userId]: link }));
    setActiveUserId(userId);
    toast("success", "Setup link generated — share it with the user");
  }

  if (users.length === 0) {
    return <p className="text-sm text-[var(--color-ink-muted)]">No pending invitations.</p>;
  }

  return (
    <ul className="divide-y divide-[var(--color-line)]">
      {users.map((u) => (
        <li key={u.userId} className="py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm">
              <span className="font-medium">{u.email}</span>
              <span className="ml-2 text-xs capitalize text-[var(--color-ink-muted)]">
                {u.role.replace("_", " ")}
              </span>
            </div>
            <button
              disabled={loadingId !== null}
              onClick={() => (links[u.userId] ? setActiveUserId(u.userId) : resend(u.userId))}
              title="Generate a new one-time password setup link (invalidates older links)"
              className="btn btn-secondary btn-sm"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden />
              {loadingId === u.userId
                ? "Generating…"
                : links[u.userId]
                  ? "Show link"
                  : "Send setup link"}
            </button>
          </div>
        </li>
      ))}
      {activeLink && activeUserId && (
        <SetupLinkModal
          link={activeLink}
          onClose={() => setActiveUserId(null)}
          onNewLink={() => resend(activeUserId)}
          busy={loadingId !== null}
        />
      )}
    </ul>
  );
}
