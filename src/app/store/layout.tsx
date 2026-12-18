import { redirect } from "next/navigation";
import { requireTenant, HttpError } from "@/lib/tenant";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { SiteHeader } from "@/components/SiteHeader";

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
      <SiteHeader
        homeHref="/store"
        logo={t.store.name.charAt(0).toUpperCase()}
        title={t.store.name}
        nav={NAV}
        email={ctx.user.email}
      />
      <main className="mx-auto max-w-[1440px] px-4 py-6">{children}</main>
    </div>
  );
}
