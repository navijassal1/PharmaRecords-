"use client";

import { useState } from "react";
import { Link2, Store } from "lucide-react";
import { useToast } from "@/components/toast";
import { SetupLinkModal } from "@/components/SetupLinkModal";
import { useRouter } from "next/navigation";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150);
}

export function CreateStoreForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [memberLimit, setMemberLimit] = useState("2");
  const [error, setError] = useState<string | null>(null);
  const [setupLink, setSetupLink] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSetupLink(null);
    setShowLink(false);
    setAdminUserId(null);
    const res = await fetch("/api/platform/stores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug,
        adminEmail,
        memberLimit: memberLimit ? Number(memberLimit) : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to create store");
      toast("error", data.error ?? "Failed to create store");
      return;
    }
    toast("success", "Store created");
    if (data.adminUserId) setAdminUserId(data.adminUserId);
    if (data.setupToken) {
      setSetupLink(`${window.location.origin}/setup-password?token=${data.setupToken}`);
      setShowLink(true);
    }
    setName("");
    setSlug("");
    setSlugEdited(false);
    setAdminEmail("");
    setMemberLimit("2");
    router.refresh();
  }

  async function regenerateLink() {
    if (!adminUserId) return;
    setRegenerating(true);
    const res = await fetch("/api/platform/users/setup-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: adminUserId }),
    });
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
      <h2 className="mb-4 font-medium">Create medical store</h2>
      <div className="grid gap-3">
        <div>
          <label className="label" htmlFor="store-name">Store name</label>
          <input
            id="store-name"
            placeholder="e.g. Guru Nanak Medicals"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugEdited) setSlug(slugify(e.target.value));
            }}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="store-slug">Slug</label>
          <input
            id="store-slug"
            placeholder="guru-nanak-medicals"
            required
            value={slug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(slugify(e.target.value));
            }}
            className="input"
          />
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Auto-generated from the store name — edit only if needed. Must be unique.
          </p>
        </div>
        <div>
          <label className="label" htmlFor="store-admin-email">Store admin email</label>
          <input
            id="store-admin-email"
            type="email"
            placeholder="admin@store.com"
            required
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="store-member-limit">Member limit</label>
          <input
            id="store-member-limit"
            type="number"
            min={1}
            max={10000}
            required
            value={memberLimit}
            onChange={(e) => setMemberLimit(e.target.value)}
            className="input"
          />
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
            Total seats including the store admin — 2 = admin + 1 chemist.
          </p>
        </div>
      </div>
      {error && <p className="mt-3 alert-error">{error}</p>}
      {setupLink && (
        <div className="alert-warn mt-3 flex items-center justify-between gap-2">
          <span>Share the one-time setup link with the store admin (valid 72h).</span>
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
          onNewLink={adminUserId ? regenerateLink : undefined}
          busy={regenerating}
        />
      )}
      <button
        type="submit"
        disabled={loading}
        className="mt-4 btn btn-primary"
      >
        <Store className="h-4 w-4" aria-hidden />
        {loading ? "Creating…" : "Create store"}
      </button>
    </form>
  );
}
