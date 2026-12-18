import { redirect } from "next/navigation";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { requireTenant, HttpError } from "@/lib/tenant";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileNav } from "@/components/MobileNav";
import { NavLinks } from "@/components/NavLinks";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/store", label: "Dashboard" },
  { href: "/store/records", label: "Records" },
  { href: "/store/users", label: "Users" },
  { href: "/store/settings/storage", label: "Storage" },
];

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (isPlatformAdmin(ctx.user)) redirect("/platform");
  let t;
  try {
    t = await requireTenant(ctx, { roles: ["store_admin"] });
  } catch (e) {
    if (e instanceof HttpError && e.status === 403) redirect("/chemist");
    throw e;
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[var(--color-line)] bg-white/80 backdrop-blur">
        <div className="relative mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/store" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand-600)] text-sm font-bold text-white">
                {t.store.name.charAt(0).toUpperCase()}
              </span>
              <span className="font-semibold text-[var(--color-ink)]">{t.store.name}</span>
            </Link>
            <MobileNav links={NAV} />
            <NavLinks links={NAV} />
          </div>
          <div className="flex items-center gap-3 text-sm text-[var(--color-ink-muted)]">
            <span className="hidden sm:inline">{ctx.user.email}</span>
            <Link href="/account/password" className="nav-link" title="Change password">
              <KeyRound className="h-4 w-4" aria-hidden />
              Password
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 py-6">{children}</main>
    </div>
  );
}
