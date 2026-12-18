import type { LucideIcon } from "lucide-react";

export function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  icon?: LucideIcon;
}) {
  return (
    <div className="card flex items-center gap-4 p-5">
      {Icon && (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      )}
      <div className="min-w-0">
        <div className="truncate text-sm text-[var(--color-ink-muted)]">{label}</div>
        <div className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
          {value}
        </div>
      </div>
    </div>
  );
}
