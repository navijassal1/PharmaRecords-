import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, storeMembers, medicalStores } from "@/db/schema";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, isPlatformAdmin } from "@/lib/auth/session";
import { createMfaChallenge, userMfaSecret } from "@/lib/auth/mfa";
import { loginSchema, parseBody } from "@/lib/validations";
import { enforceRateLimit, handleError, jsonError, requestMeta } from "@/lib/api";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const meta = await requestMeta();
    const ip = meta.ip ?? "unknown";
    enforceRateLimit(`login:${ip}`, 10, 60_000);

    const body = await req.json().catch(() => null);
    const { email, password } = parseBody(loginSchema, body);

    const rows = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    const user = rows[0];
    // uniform failure to avoid user enumeration
    if (!user || !(await verifyPassword(user.passwordHash, password))) {
      return jsonError(401, "Invalid credentials");
    }
    if (user.status !== "active") {
      return jsonError(403, "Account is not active");
    }

    if (isPlatformAdmin(user)) {
      const secret = userMfaSecret(user);
      if (user.mfaEnabled === "1" && secret) {
        await createMfaChallenge(user.id);
        return NextResponse.json({ mfaRequired: true });
      }
      // platform admin without MFA: allow session; platform routes require MFA setup
      await createSession(user.id, meta);
      return NextResponse.json({ mfaRequired: false, needsMfaSetup: true });
    }

    // resolve active store: first active membership in an active store
    const memberships = await db
      .select({ member: storeMembers, store: medicalStores })
      .from(storeMembers)
      .innerJoin(medicalStores, eq(storeMembers.storeId, medicalStores.id))
      .where(and(eq(storeMembers.userId, user.id), eq(storeMembers.status, "active")));
    const usable = memberships.find((m) => m.store.status === "active");
    if (!usable) {
      return jsonError(403, "No active store membership");
    }

    await createSession(user.id, { ...meta, activeStoreId: usable.store.id });
    await audit({
      actorId: user.id,
      storeId: usable.store.id,
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      ip,
    });
    return NextResponse.json({ mfaRequired: false });
  } catch (e) {
    return handleError(e);
  }
}
