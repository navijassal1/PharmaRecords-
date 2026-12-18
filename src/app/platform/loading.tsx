import { DashboardSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return <DashboardSkeleton stats={4} actions={2} sidebarCards={2} />;
}
