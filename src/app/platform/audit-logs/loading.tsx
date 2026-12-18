import { BreadcrumbSkeleton, Skeleton, TableSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div>
      <BreadcrumbSkeleton />
      <Skeleton className="mb-4 mt-2 h-7 w-52" />
      <TableSkeleton rows={10} />
    </div>
  );
}
