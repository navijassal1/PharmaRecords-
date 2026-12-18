import { redirect } from "next/navigation";
import { requireTenant, HttpError } from "@/lib/tenant";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { SiteHeader, type NavItem } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

const PLATFORM_NAV: NavItem[] = [
  { href: "/platform", label: "Dashboard" },
  { href: "/platform/stores", label: "Stores" },
  { href: "/platform/records", label: "Record lookup" },
  { href: "/platform/audit-logs", label: "Audit logs" },
  { href: "/platform/setup-mfa", label: "Security" },
];

const STORE_NAV: NavItem[] = [
  { href: "/store", label: "Dashboard" },
  { href: "/store/records", label: "Records" },
  { href: "/store/users", label: "Users" },
  { href: "/store/settings/storage", label: "Storage" },
];

const CHEMIST_NAV: NavItem[] = [
  { href: "/chemist", label: "Dashboard" },
  { href: "/chemist/records", label: "My Records" },
  { href: "/chemist/records/new", label: "Submit New Record" },
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  if (isPlatformAdmin(ctx.user)) {
    return (
      <div className="min-h-screen">
        <SiteHeader
          homeHref="/platform"
          logo="M"
          title="Platform Console"
          nav={PLATFORM_NAV}
          email={ctx.user.email}
        />
        <main className="mx-auto max-w-[1440px] px-4 py-6">{children}</main>
      </div>
    );
  }

  let t;
  try {
    t = await requireTenant(ctx);
  } catch (e) {
    if (e instanceof HttpError) redirect("/login");
    throw e;
  }

  const isAdmin = ctx.memberships.some((m) => m.role === "store_admin");

  return (
    <div className="min-h-screen">
      <SiteHeader
        homeHref={isAdmin ? "/store" : "/chemist"}
        logo={t.store.name.charAt(0).toUpperCase()}
        title={t.store.name}
        nav={isAdmin ? STORE_NAV : CHEMIST_NAV}
        email={ctx.user.email}
      />
      <main className="mx-auto max-w-[1440px] px-4 py-6">{children}</main>
    </div>
  );
}
