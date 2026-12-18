import { BreadcrumbSkeleton, FormCardSkeleton, PageHeaderSkeleton, TableSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-5">
      <BreadcrumbSkeleton />
      <PageHeaderSkeleton />
      <div className="grid gap-5 xl:grid-cols-[minmax(300px,400px)_1fr]">
        <FormCardSkeleton fields={4} submit={false} />
        <TableSkeleton rows={6} />
      </div>
    </div>
  );
}
