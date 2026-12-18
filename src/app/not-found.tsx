import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 text-center">
      <div className="card max-w-md p-10">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-brand-50)] text-2xl font-bold text-[var(--color-brand-600)]">
          404
        </div>
        <h1 className="text-xl font-semibold text-[var(--color-ink)]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          The page you&apos;re looking for doesn&apos;t exist or you don&apos;t have
          access to it. If you believe this is a mistake, contact your store
          administrator.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Go to dashboard
          </Link>
          <Link href="/login" className="btn btn-secondary">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
