"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { navIcon } from "./nav-icons";

export function MobileNav({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="md:hidden">
      <button
        aria-label="Menu" title="Menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-md p-2 text-[var(--color-ink-muted)] hover:bg-[var(--color-line)]"
      >
        {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
      </button>
      {open && (
        <nav className="absolute left-0 right-0 top-full border-b border-[var(--color-line)] bg-white px-4 py-3 shadow-lg">
          <div className="flex flex-col gap-1">
            {links.map((l) => {
              const Icon = navIcon(l.href);
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
                    active
                      ? "bg-[var(--color-brand-50)] font-medium text-[var(--color-brand-700)]"
                      : "text-[var(--color-ink-muted)] hover:bg-[var(--color-line)]"
                  }`}
                >
                  {Icon && <Icon className="h-4 w-4" aria-hidden />}
                  {l.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
