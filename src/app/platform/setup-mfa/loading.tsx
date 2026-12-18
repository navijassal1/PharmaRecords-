import { BreadcrumbSkeleton, PageHeaderSkeleton, Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-5">
      <BreadcrumbSkeleton />
      <PageHeaderSkeleton />
      <div className="card max-w-lg space-y-4 p-6">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}
