import { BreadcrumbSkeleton, FormCardSkeleton, PageHeaderSkeleton, Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-5">
      <BreadcrumbSkeleton />
      <PageHeaderSkeleton />
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="card space-y-4 p-5">
          <Skeleton className="h-5 w-36" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
        <FormCardSkeleton fields={4} />
      </div>
    </div>
  );
}
