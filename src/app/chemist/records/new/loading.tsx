import { BreadcrumbSkeleton, FormCardSkeleton, Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="max-w-xl">
      <BreadcrumbSkeleton />
      <div className="mb-5 mt-2 space-y-2">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <FormCardSkeleton fields={5} />
    </div>
  );
}
