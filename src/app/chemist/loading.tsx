import { DashboardSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return <DashboardSkeleton stats={2} actions={1} sidebarCards={2} />;
}
