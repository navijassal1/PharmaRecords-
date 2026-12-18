import { redirect } from "next/navigation";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { SiteHeader } from "@/components/SiteHeader";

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
      <SiteHeader
        homeHref="/platform"
        logo="M"
        title="Platform Console"
        nav={NAV}
        email={ctx.user.email}
      />
      <main className="mx-auto max-w-[1440px] px-4 py-6">{children}</main>
    </div>
  );
}
