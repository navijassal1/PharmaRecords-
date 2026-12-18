import {
  ClipboardList,
  Cloud,
  FilePlus2,
  FileSearch,
  FileText,
  LayoutDashboard,
  ScrollText,
  ShieldCheck,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "/store": LayoutDashboard,
  "/store/records": ClipboardList,
  "/store/users": Users,
  "/store/settings/storage": Cloud,
  "/chemist": LayoutDashboard,
  "/chemist/records": FileText,
  "/chemist/records/new": FilePlus2,
  "/platform": LayoutDashboard,
  "/platform/stores": Store,
  "/platform/records": FileSearch,
  "/platform/audit-logs": ScrollText,
  "/platform/setup-mfa": ShieldCheck,
};

export function navIcon(href: string): LucideIcon | null {
  return ICONS[href] ?? null;
}
