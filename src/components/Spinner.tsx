export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-brand-600)]" />
        <p className="text-sm text-[var(--color-ink-muted)]">{label}</p>
      </div>
    </div>
  );
}
