import type { LucideIcon } from "lucide-react";

export function EmptyTableRow({
  colSpan,
  icon: Icon,
  title,
  hint,
}: {
  colSpan: number;
  icon: LucideIcon;
  title: string;
  hint?: string;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="td py-10 text-center">
        <div className="flex flex-col items-center gap-2 text-[var(--color-ink-muted)]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-surface)]">
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-sm font-medium text-[var(--color-ink)]">{title}</span>
          {hint && <span className="max-w-sm text-xs">{hint}</span>}
        </div>
      </td>
    </tr>
  );
}
