import { NextResponse } from "next/server";
import { requireAuth, handleError, enforceRateLimit, requestMeta } from "@/lib/api";
import { storeMfaSecret, userMfaSecret } from "@/lib/auth/mfa";
import { base32Encode, randomBytes } from "@/lib/crypto";
import { audit } from "@/lib/audit";

// Generates (or returns existing) TOTP secret for the authenticated user.
// Secret is stored encrypted server-side; only the base32 secret + otpauth
// URL are returned so the user can enroll in their authenticator app.
export async function POST() {
  try {
    const ctx = await requireAuth();
    enforceRateLimit(`mfa-setup:${ctx.user.id}`, 10, 60_000);

    const existing = userMfaSecret(ctx.user);
    const secret = existing ?? base32Encode(randomBytes(20));
    if (!existing) {
      await storeMfaSecret(ctx.user.id, secret);
      const meta = await requestMeta();
      await audit({
        actorId: ctx.user.id,
        storeId: ctx.session.activeStoreId,
        action: "auth.mfa_secret_generated",
        entityType: "user",
        entityId: ctx.user.id,
        ip: meta.ip,
      });
    }

    const issuer = process.env.APP_ISSUER ?? "Medical Chemist Portal";
    const otpauth = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(ctx.user.email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
    return NextResponse.json({ secret, otpauth });
  } catch (e) {
    return handleError(e);
  }
}
