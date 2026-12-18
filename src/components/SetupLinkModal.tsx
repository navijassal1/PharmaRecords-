"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, ExternalLink, RefreshCw, X } from "lucide-react";
import { useToast } from "@/components/toast";

export function SetupLinkModal({
  link,
  onClose,
  onNewLink,
  busy = false,
}: {
  link: string;
  onClose: () => void;
  onNewLink?: () => void;
  busy?: boolean;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast("success", "Link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("error", "Copy failed — select the link manually");
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Password setup link"
    >
      <div className="flex min-h-full items-center justify-center">
      <div
        className="card w-full max-w-lg p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-ink)]">
              Password setup link
            </h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Share this one-time link with the user. It expires in 72 hours and can only be
              used once — creating a new link invalidates this one.
            </p>
          </div>
          <button
            onClick={onClose}
            title="Close"
            aria-label="Close dialog"
            className="rounded-md p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <code className="input flex-1 truncate text-xs" title={link}>
            {link}
          </code>
          <button onClick={copy} className="btn btn-primary shrink-0">
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="badge badge-amber">Single-use · 72h expiry</span>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-line)] pt-4">
          {onNewLink ? (
            <button
              type="button"
              onClick={onNewLink}
              disabled={busy}
              title="Generate a new link — the current one will stop working"
              className="btn btn-secondary"
            >
              <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} aria-hidden />
              {busy ? "Creating…" : "Create new link"}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
              Open link
            </a>
            <button onClick={onClose} className="btn btn-primary">
              Done
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>,
    document.body,
  );
}
