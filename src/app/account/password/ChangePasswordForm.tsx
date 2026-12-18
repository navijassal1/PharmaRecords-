"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ChangePasswordForm() {
  const router = useRouter();
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Failed");
      return;
    }
    setDone(true);
    setTimeout(() => router.push("/"), 800);
  }

  return (
    <form onSubmit={onSubmit} className="card w-full max-w-sm p-8">
      <h1 className="mb-6 text-xl font-semibold">Change password</h1>
      <label className="label" htmlFor="cur">
        Current password
      </label>
      <input
        id="cur"
        type="password"
        required
        autoComplete="current-password"
        value={currentPassword}
        onChange={(e) => setCurrent(e.target.value)}
        className="mb-4 w-full input"
      />
      <label className="label" htmlFor="new">
        New password (min 10 chars)
      </label>
      <input
        id="new"
        type="password"
        required
        minLength={10}
        autoComplete="new-password"
        value={newPassword}
        onChange={(e) => setNew(e.target.value)}
        className="mb-6 w-full input"
      />
      {error && <p className="mb-4 alert-error">{error}</p>}
      {done && <p className="mb-4 alert-success">Password updated. Redirecting…</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full btn btn-primary"
      >
        {loading ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
