"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MfaPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/mfa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Verification failed");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-brand-600)] text-xl font-bold text-white">
            M
          </div>
          <h1 className="text-xl font-semibold text-[var(--color-ink)]">
            Two-factor authentication
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Enter the 6-digit code from your authenticator app
          </p>
        </div>
        <form onSubmit={onSubmit} className="card p-6">
          <label className="label" htmlFor="code">
            Authentication code
          </label>
          <input
            id="code"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="input mb-6 text-center text-lg tracking-[0.5em]"
            placeholder="000000"
          />
          {error && (
            <p className="mb-4 alert-error">
              {error}
            </p>
          )}
          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? "Verifying…" : "Verify"}
          </button>
        </form>
      </div>
    </main>
  );
}
