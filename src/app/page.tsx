import { redirect } from "next/navigation";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (isPlatformAdmin(ctx.user)) redirect("/platform");
  const active = ctx.memberships.find(
    (m) => m.storeId === ctx.session.activeStoreId && m.status === "active",
  );
  if (!active) redirect("/login");
  redirect(active.role === "store_admin" ? "/store" : "/chemist");
}
