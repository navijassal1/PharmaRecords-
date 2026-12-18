import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileNav } from "@/components/MobileNav";
import { NavLinks } from "@/components/NavLinks";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/platform", label: "Dashboard" },
  { href: "/platform/stores", label: "Stores" },
  { href: "/platform/records", label: "Record lookup" },
  { href: "/platform/audit-logs", label: "Audit logs" },
  { href: "/platform/setup-mfa", label: "Security" },
];

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (!isPlatformAdmin(ctx.user)) redirect("/");

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[var(--color-line)] bg-white/80 backdrop-blur">
        <div className="relative mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/platform" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-brand-600)] text-sm font-bold text-white">
                M
              </span>
              <span className="font-semibold text-[var(--color-ink)]">Platform Console</span>
            </Link>
            <MobileNav links={NAV} />
            <NavLinks links={NAV} />
          </div>
          <div className="flex items-center gap-3 text-sm text-[var(--color-ink-muted)]">
            <span className="hidden sm:inline">{ctx.user.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 py-6">{children}</main>
    </div>
  );
}
