import { BreadcrumbSkeleton, FormCardSkeleton, PageHeaderSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-5">
      <BreadcrumbSkeleton />
      <PageHeaderSkeleton />
      <FormCardSkeleton fields={3} submit={false} />
    </div>
  );
}
