import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-sm">
      {items.map((c, i) => {
        const last = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && (
              <ChevronRight className="h-3.5 w-3.5 text-[var(--color-ink-muted)]" aria-hidden />
            )}
            {c.href && !last ? (
              <Link
                href={c.href}
                className="text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-brand-700)]"
              >
                {c.label}
              </Link>
            ) : (
              <span
                className={
                  last
                    ? "font-medium text-[var(--color-ink)]"
                    : "text-[var(--color-ink-muted)]"
                }
                aria-current={last ? "page" : undefined}
              >
                {c.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
