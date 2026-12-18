import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { consumeMfaChallenge, userMfaSecret } from "@/lib/auth/mfa";
import { createSession, isPlatformAdmin } from "@/lib/auth/session";
import { verifyTotp } from "@/lib/crypto";
import { mfaVerifySchema, parseBody } from "@/lib/validations";
import { enforceRateLimit, handleError, jsonError, requestMeta } from "@/lib/api";
import { MFA_COOKIE } from "@/lib/env";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const meta = await requestMeta();
    const jar = await cookies();
    const challengeToken = jar.get(MFA_COOKIE)?.value;
    const body = await req.json().catch(() => null);
    const parsed = parseBody(mfaVerifySchema, { ...(body ?? {}), challengeToken: challengeToken ?? body?.challengeToken });

    enforceRateLimit(`mfa:${meta.ip ?? "unknown"}`, 10, 60_000);

    const user = await consumeMfaChallenge(parsed.challengeToken);
    if (!user) return jsonError(401, "Invalid or expired challenge");
    const secret = userMfaSecret(user);
    if (!secret || user.mfaEnabled !== "1" || !verifyTotp(secret, parsed.code)) {
      return jsonError(401, "Invalid code");
    }
    if (!isPlatformAdmin(user)) return jsonError(403, "Forbidden");

    jar.delete(MFA_COOKIE);
    await createSession(user.id, meta);
    await audit({ actorId: user.id, action: "auth.login.mfa", entityType: "user", entityId: user.id, ip: meta.ip });
    return NextResponse.json({ ok: true, needsMfaSetup: false });
  } catch (e) {
    return handleError(e);
  }
}
