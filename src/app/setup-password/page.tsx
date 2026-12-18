"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function SetupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/setup-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Setup failed");
      return;
    }
    router.push("/login");
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-brand-600)] text-xl font-bold text-white">
          M
        </div>
        <h1 className="text-xl font-semibold text-[var(--color-ink)]">Set your password</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Choose a password of at least 10 characters
        </p>
      </div>
      <form onSubmit={onSubmit} className="card p-6">
        {!token && (
          <p className="mb-4 alert-error">
            Missing setup token — use the link from your invitation.
          </p>
        )}
        <label className="label" htmlFor="pw">
          New password
        </label>
        <input
          id="pw"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input mb-4"
        />
        <label className="label" htmlFor="pw2">
          Confirm password
        </label>
        <input
          id="pw2"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="input mb-6"
        />
        {error && (
          <p className="mb-4 alert-error">{error}</p>
        )}
        <button type="submit" disabled={loading || !token} className="btn btn-primary w-full">
          {loading ? "Saving…" : "Set password"}
        </button>
      </form>
    </div>
  );
}

export default function SetupPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Suspense>
        <SetupForm />
      </Suspense>
    </main>
  );
}
