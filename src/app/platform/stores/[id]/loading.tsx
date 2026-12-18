import { Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-4 w-56" />
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="card space-y-3 p-6 xl:col-span-2">
          <Skeleton className="h-5 w-32" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
        <div className="space-y-5">
          <div className="card space-y-3 p-5">
            <Skeleton className="h-5 w-28" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
          <div className="card p-5">
            <Skeleton className="h-5 w-32" />
          </div>
        </div>
      </div>
    </div>
  );
}
