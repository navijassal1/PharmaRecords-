import { medicalStores } from "@/db/schema";
import { getAuthContext, type AuthContext } from "./auth/session";
import type { MembershipRole } from "./types";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function notFound(): never {
  // Non-disclosing: cross-tenant resources look identical to missing ones.
  throw new HttpError(404, "Not found");
}

export interface TenantContext {
  ctx: AuthContext;
  storeId: string;
  store: typeof medicalStores.$inferSelect;
  role: MembershipRole;
  memberId: string;
}

/**
 * Resolve and verify the tenant context for the current request.
 * Store comes from the session's active_store_id (or the user's single
 * membership) and is ALWAYS re-validated against live DB rows.
 */
export async function requireTenant(
  ctx: AuthContext,
  opts: { roles?: MembershipRole[] } = {},
): Promise<TenantContext> {
  const storeId = ctx.session.activeStoreId;
  if (!storeId) throw new HttpError(403, "No active store context");

  const member = ctx.memberships.find((m) => m.storeId === storeId);
  if (!member || member.status !== "active") {
    notFound();
  }
  if (member.store.status !== "active") {
    throw new HttpError(403, "Store is not active");
  }
  const role = member.role as MembershipRole;
  if (opts.roles && !opts.roles.includes(role)) {
    throw new HttpError(403, "Insufficient permissions");
  }
  return {
    ctx,
    storeId,
    store: member.store,
    role,
    memberId: member.id,
  };
}

/** Require an authenticated session and resolve the active-store tenant. */
export async function requireTenantContext(
  opts: { roles?: MembershipRole[] } = {},
): Promise<TenantContext> {
  const ctx = await getAuthContext();
  if (!ctx) throw new HttpError(401, "Authentication required");
  return requireTenant(ctx, opts);
}
