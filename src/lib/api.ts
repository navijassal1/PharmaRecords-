import { getAuthContext, isPlatformAdmin, requestMeta, type AuthContext } from "./auth/session";
import { HttpError } from "./tenant";
import { rateLimit } from "./rate-limit";
import { NextResponse } from "next/server";

export function jsonError(status: number, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function handleError(e: unknown): NextResponse {
  if (e instanceof HttpError) return jsonError(e.status, e.message);
  if (e instanceof Error && "status" in e) {
    const err = e as Error & { status: number; details?: unknown };
    return jsonError(err.status, err.message, err.details ? { details: err.details } : undefined);
  }
  console.error("[api] unhandled error", e);
  return jsonError(500, "Internal server error");
}

/** Require any authenticated, non-disabled user. */
export async function requireAuth(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) throw new HttpError(401, "Authentication required");
  return ctx;
}

export function requirePlatformAdmin(ctx: AuthContext): void {
  if (!isPlatformAdmin(ctx.user)) throw new HttpError(403, "Forbidden");
}

/** Platform Super Admin + enrolled MFA — required for all platform APIs. */
export async function requirePlatformAdminMfa(): Promise<AuthContext> {
  const ctx = await requireAuth();
  requirePlatformAdmin(ctx);
  if (ctx.user.mfaEnabled !== "1") {
    throw new HttpError(403, "MFA enrollment required for platform administration");
  }
  return ctx;
}

export { requestMeta };

/** Rate limit helper; throws 429. key should include ip/tenant/route. */
export function enforceRateLimit(key: string, limit: number, windowMs: number): void {
  const r = rateLimit(key, limit, windowMs);
  if (!r.ok) {
    throw new HttpError(429, "Too many requests");
  }
}
