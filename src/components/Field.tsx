export function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-[var(--color-ink-muted)]">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-[var(--color-ink)]">{value}</dd>
    </div>
  );
}
