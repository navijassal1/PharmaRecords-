import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { getAuthContext, isPlatformAdmin } from "@/lib/auth/session";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ChangePasswordForm } from "./ChangePasswordForm";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const isPlatform = isPlatformAdmin(ctx.user);
  const isAdmin = ctx.memberships.some((m) => m.role === "store_admin");
  const dash = isPlatform ? "/platform" : isAdmin ? "/store" : "/chemist";

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center">
      <Breadcrumbs items={[{ label: "Dashboard", href: dash }, { label: "Password" }]} />
      <div className="card p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-brand-50)] text-[var(--color-brand-600)]">
            <KeyRound className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-base font-semibold text-[var(--color-ink)]">Change password</h1>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Other sessions will be signed out after the change.
            </p>
          </div>
        </div>
        <ChangePasswordForm />
      </div>
    </div>
  );
}
