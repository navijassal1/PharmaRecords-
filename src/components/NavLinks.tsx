"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navIcon } from "./nav-icons";

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {links.map((n) => {
        const active = n.href === "/store" || n.href === "/chemist" || n.href === "/platform"
          ? pathname === n.href
          : pathname.startsWith(n.href);
        const Icon = navIcon(n.href);
        return (
          <Link key={n.href} href={n.href} className={`nav-link${active ? " active" : ""}`}>
            {Icon && <Icon className="h-4 w-4" aria-hidden />}
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
