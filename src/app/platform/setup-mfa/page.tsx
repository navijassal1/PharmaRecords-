"use client";

import { useState } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export default function SetupMfaPage() {
  const [step, setStep] = useState<"idle" | "scan" | "done">("idle");
  const [secret, setSecret] = useState("");
  const [otpauth, setOtpauth] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function startSetup() {
    setError(null);
    const res = await fetch("/api/auth/mfa/setup", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Failed");
      return;
    }
    setSecret(data.secret);
    setOtpauth(data.otpauth);
    setStep("scan");
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/mfa/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Invalid code");
      return;
    }
    setStep("done");
  }

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Platform", href: "/platform" }, { label: "Security" }]} />
      <div>
        <h1 className="page-title">Two-factor authentication</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          MFA is mandatory for Platform Super Admin accounts.
        </p>
      </div>
      <div className="card max-w-lg p-6">
        {step === "idle" && (
          <button onClick={startSetup} className="btn btn-primary">
            Set up authenticator
          </button>
        )}
        {step === "scan" && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-ink-muted)]">
              Add this account to your authenticator app using the key below (or otpauth URI),
              then enter the 6-digit code to confirm.
            </p>
            <div className="rounded-md bg-[var(--color-surface)] p-3">
              <div className="text-xs text-[var(--color-ink-muted)]">Secret</div>
              <code className="text-sm">{secret}</code>
            </div>
            <div className="break-all rounded-md bg-[var(--color-surface)] p-3 text-xs text-[var(--color-ink-muted)]">{otpauth}</div>
            <form onSubmit={confirm} className="flex items-center gap-2">
              <input
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="w-32 input text-center text-lg tracking-widest"
              />
              <button type="submit" className="btn btn-primary">
                Confirm
              </button>
            </form>
          </div>
        )}
        {step === "done" && (
          <p className="alert-success">MFA enabled. You will be asked for a code at each login.</p>
        )}
        {error && <p className="mt-3 alert-error">{error}</p>}
      </div>
    </div>
  );
}
