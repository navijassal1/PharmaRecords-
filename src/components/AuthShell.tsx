import { Pill, ShieldCheck, Users, ScrollText } from "lucide-react";
import type { ReactNode } from "react";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Bank-grade security",
    text: "Encrypted Aadhaar data, private bill storage and MFA for platform admins.",
  },
  {
    icon: Users,
    title: "Multi-store teams",
    text: "Store admins and chemists with role-based access per pharmacy.",
  },
  {
    icon: ScrollText,
    title: "Full audit trail",
    text: "Every sensitive action is logged and traceable.",
  },
];

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen bg-white">
      {/* Brand panel — desktop only */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-gradient-to-br from-[var(--color-brand-600)] via-[var(--color-brand-700)] to-[var(--color-brand-900)] p-10 text-white lg:flex xl:p-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-black/10 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <Pill className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <p className="font-semibold leading-tight">Medical Chemist Portal</p>
            <p className="text-xs text-white/70">Record management for pharmacies</p>
          </div>
        </div>

        <div className="relative space-y-8">
          <div>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">
              Every prescription,
              <br />
              securely on record.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
              A multi-tenant platform for medical stores to submit, search and
              audit customer records with encrypted identity data.
            </p>
          </div>
          <ul className="space-y-4">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <f.icon className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-medium">{f.title}</p>
                  <p className="text-xs leading-relaxed text-white/70">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          © {new Date().getFullYear()} Medical Chemist Portal · Secure access only
        </p>
      </aside>

      {/* Form side */}
      <section className="flex flex-1 flex-col">
        {/* Mobile brand bar */}
        <div className="flex items-center gap-3 border-b border-[var(--color-line)] px-5 py-4 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-brand-600)] text-white">
            <Pill className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--color-ink)]">Medical Chemist Portal</p>
            <p className="text-xs text-[var(--color-ink-muted)]">Pharmacy record management</p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">{subtitle}</p>
            </div>
            <div className="card p-6 sm:p-7">{children}</div>
            <p className="mt-6 text-center text-xs text-[var(--color-ink-muted)]">
              Protected access · Activity is audit-logged
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
