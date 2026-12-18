"use client";

import { useState } from "react";
import { PlugZap, Save } from "lucide-react";
import { useToast } from "@/components/toast";
import { useRouter } from "next/navigation";

interface Initial {
  cloudName: string;
  apiKey: string;
  status: string;
  verifiedAt: string | null;
}

export function StorageForm({ initial }: { initial: Initial | null }) {
  const router = useRouter();
  const toast = useToast();
  const [cloudName, setCloudName] = useState(initial?.cloudName ?? "");
  const [apiKey, setApiKey] = useState(initial?.apiKey ?? "");
  const [apiSecret, setApiSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMsg(null);
    const res = await fetch("/api/store/storage", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cloudName, apiKey, apiSecret }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Save failed");
      toast("error", data.error ?? "Save failed");
      return;
    }
    setApiSecret("");
    setMsg("Saved. Status is pending until the connection test passes.");
    toast("success", "Storage settings saved");
    router.refresh();
  }

  async function test() {
    setTesting(true);
    setError(null);
    setMsg(null);
    const res = await fetch("/api/store/storage/test", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setTesting(false);
    if (!res.ok) {
      setError(data.error ?? "Test failed");
      toast("error", data.error ?? "Test failed");
      return;
    }
    setMsg(data.ok ? "Connection verified — storage is active." : "Connection failed — check credentials.");
    toast(data.ok ? "success" : "error", data.ok ? "Cloudinary connection verified" : "Connection test failed");
    router.refresh();
  }

  return (
    <div className="card space-y-4 p-6">
      {initial && (
        <p className="text-sm text-[var(--color-ink-muted)]">
          Current status: <strong>{initial.status}</strong>
          {initial.verifiedAt && ` · verified ${initial.verifiedAt.slice(0, 10)}`}
        </p>
      )}
      <form onSubmit={save} className="grid gap-3">
        <div>
          <label className="label" htmlFor="cloud-name">Cloud name</label>
          <input
            id="cloud-name"
            required
            placeholder="e.g. d3example"
            value={cloudName}
            onChange={(e) => setCloudName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="api-key">API key</label>
          <input
            id="api-key"
            required
            placeholder="123456789012345"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="api-secret">API secret</label>
          <input
            id="api-secret"
            required
            type="password"
            placeholder={initial ? "Enter to replace saved secret" : "••••••••••••"}
            value={apiSecret}
            onChange={(e) => setApiSecret(e.target.value)}
            autoComplete="off"
            className="input"
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="btn btn-primary">
            <Save className="h-4 w-4" aria-hidden />
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={test}
            disabled={testing || !initial}
            className="btn btn-secondary"
          >
            <PlugZap className="h-4 w-4" aria-hidden />
            {testing ? "Testing…" : "Test connection"}
          </button>
        </div>
      </form>
      {error && <p className="alert-error">{error}</p>}
      {msg && <p className="alert-success">{msg}</p>}
    </div>
  );
}
