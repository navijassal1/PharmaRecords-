import Link from "next/link";
import { KeyRound } from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileNav } from "@/components/MobileNav";
import { NavLinks } from "@/components/NavLinks";

export type NavItem = { href: string; label: string };

export function SiteHeader({
  homeHref,
  logo,
  title,
  nav,
  email,
}: {
  homeHref: string;
  logo: string;
  title: string;
  nav: NavItem[];
  email: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-line)] bg-white/80 backdrop-blur">
      <div className="relative mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href={homeHref} className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand-600)] text-sm font-bold text-white">
              {logo}
            </span>
            <span className="font-semibold text-[var(--color-ink)]">{title}</span>
          </Link>
          <MobileNav links={nav} />
          <NavLinks links={nav} />
        </div>
        <div className="flex items-center gap-3 text-sm text-[var(--color-ink-muted)]">
          <span className="hidden sm:inline">{email}</span>
          <Link href="/account/password" className="nav-link" title="Change password">
            <KeyRound className="h-4 w-4" aria-hidden />
            Password
          </Link>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
