import { redirect } from "next/navigation";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  const dash = isPlatformAdmin(ctx.user)
    ? "/platform"
    : ctx.memberships.some((m) => m.role === "store_admin")
      ? "/store"
      : "/chemist";
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-surface)] p-4">
      <div className="w-full max-w-md">
        <Breadcrumbs items={[{ label: "Dashboard", href: dash }, { label: "Password" }]} />
        <ChangePasswordForm />
      </div>
    </main>
  );
}
