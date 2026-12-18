export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-[var(--color-line)] ${className}`} />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-[var(--color-line)] bg-[#f9fafb] px-4 py-3">
        <Skeleton className="h-3 w-48" />
      </div>
      <div className="divide-y divide-[var(--color-line)]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-4 px-4 py-3">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="card flex items-center gap-4 p-5">
      <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-12" />
      </div>
    </div>
  );
}

export function BreadcrumbSkeleton() {
  return <Skeleton className="h-3.5 w-44" />;
}

export function PageHeaderSkeleton({ actions = 0 }: { actions?: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {actions > 0 && (
        <div className="flex gap-2">
          {Array.from({ length: actions }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-32" />
          ))}
        </div>
      )}
    </div>
  );
}

export function SidebarCardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-3 p-5">
          <Skeleton className="h-4 w-28" />
          {Array.from({ length: 3 }).map((_, j) => (
            <Skeleton key={j} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton({
  stats = 4,
  actions = 2,
  sidebarCards = 2,
}: {
  stats?: number;
  actions?: number;
  sidebarCards?: number;
}) {
  return (
    <div className="space-y-5">
      <PageHeaderSkeleton actions={actions} />
      <CardsSkeleton count={stats} />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TableSkeleton />
        </div>
        <SidebarCardsSkeleton count={sidebarCards} />
      </div>
    </div>
  );
}

export function FormCardSkeleton({ fields = 4, submit = true }: { fields?: number; submit?: boolean }) {
  return (
    <div className="card space-y-4 p-5">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
      {submit && (
        <div className="flex justify-end gap-2 border-t border-[var(--color-line)] pt-4">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-28" />
        </div>
      )}
    </div>
  );
}
