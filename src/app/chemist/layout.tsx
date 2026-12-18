import { redirect } from "next/navigation";
import { requireTenant, HttpError } from "@/lib/tenant";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/chemist", label: "Dashboard" },
  { href: "/chemist/records", label: "My Records" },
  { href: "/chemist/records/new", label: "Submit New Record" },
];

export default async function ChemistLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (isPlatformAdmin(ctx.user)) redirect("/platform");
  let t;
  try {
    t = await requireTenant(ctx);
  } catch (e) {
    if (e instanceof HttpError) redirect("/login");
    throw e;
  }

  return (
    <div className="min-h-screen">
      <SiteHeader
        homeHref="/chemist"
        logo={t.store.name.charAt(0).toUpperCase()}
        title={t.store.name}
        nav={NAV}
        email={ctx.user.email}
      />
      <main className="mx-auto max-w-[1440px] px-4 py-6">{children}</main>
    </div>
  );
}
