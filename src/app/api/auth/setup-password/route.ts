import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { passwordResetTokens, users, storeMembers } from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { setupPasswordSchema, parseBody } from "@/lib/validations";
import { handleError, jsonError, enforceRateLimit, requestMeta } from "@/lib/api";
import { audit } from "@/lib/audit";
import { sha256 } from "@/lib/crypto";

export async function POST(req: NextRequest) {
  try {
    const meta = await requestMeta();
    enforceRateLimit(`setup:${meta.ip ?? "unknown"}`, 10, 60_000);
    const body = await req.json().catch(() => null);
    const { token, password } = parseBody(setupPasswordSchema, body);

    const rows = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, sha256(token)),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);
    const row = rows[0];
    if (!row) return jsonError(400, "Invalid or expired setup link");

    await db
      .update(users)
      .set({
        passwordHash: await hashPassword(password),
        status: "active",
        updatedAt: new Date(),
      })
      .where(eq(users.id, row.userId));
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, row.id));
    // Activate only memberships still waiting for setup — never resurrect
    // memberships an admin deliberately disabled.
    await db
      .update(storeMembers)
      .set({ status: "active", updatedAt: new Date() })
      .where(and(eq(storeMembers.userId, row.userId), eq(storeMembers.status, "invited")));
    await audit({
      actorId: row.userId,
      action: "auth.setup_password",
      entityType: "user",
      entityId: row.userId,
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
