export type MembershipRole = "store_admin" | "chemist";
export type PlatformRole = "platform_super_admin";
export type Role = MembershipRole | PlatformRole;

export const ROLE_LABELS: Record<string, string> = {
  platform_super_admin: "Platform Super Admin",
  store_admin: "Store Admin",
  chemist: "Chemist",
};
