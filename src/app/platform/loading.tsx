import { CardsSkeleton, TableSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <CardsSkeleton />
      <TableSkeleton />
    </div>
  );
}
