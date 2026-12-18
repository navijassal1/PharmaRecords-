import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleError, enforceRateLimit, jsonError, requestMeta } from "@/lib/api";
import { confirmMfa, userMfaSecret } from "@/lib/auth/mfa";
import { verifyTotp } from "@/lib/crypto";
import { mfaSetupSchema, parseBody } from "@/lib/validations";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth();
    const meta = await requestMeta();
    enforceRateLimit(`mfa-confirm:${ctx.user.id}`, 10, 60_000);
    const body = await req.json().catch(() => null);
    const { code } = parseBody(mfaSetupSchema, body);

    const secret = userMfaSecret(ctx.user);
    if (!secret) return jsonError(400, "No pending MFA secret — call setup first");
    if (!verifyTotp(secret, code)) return jsonError(401, "Invalid code");

    await confirmMfa(ctx.user.id);
    await audit({
      actorId: ctx.user.id,
      storeId: ctx.session.activeStoreId,
      action: "auth.mfa_enabled",
      entityType: "user",
      entityId: ctx.user.id,
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
