import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireAuth, handleError, jsonError, requestMeta } from "@/lib/api";
import { revokeUserSessions } from "@/lib/auth/session";
import { changePasswordSchema, parseBody } from "@/lib/validations";
import { audit } from "@/lib/audit";
import { enforceRateLimit } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth();
    const meta = await requestMeta();
    enforceRateLimit(`changepw:${ctx.user.id}`, 10, 60_000);
    const body = await req.json().catch(() => null);
    const { currentPassword, newPassword } = parseBody(changePasswordSchema, body);

    if (!(await verifyPassword(ctx.user.passwordHash, currentPassword))) {
      return jsonError(400, "Current password is incorrect");
    }
    await db
      .update(users)
      .set({ passwordHash: await hashPassword(newPassword), updatedAt: new Date() })
      .where(eq(users.id, ctx.user.id));
    await revokeUserSessions(ctx.user.id, ctx.session.id);
    await audit({
      actorId: ctx.user.id,
      storeId: ctx.session.activeStoreId,
      action: "auth.change_password",
      entityType: "user",
      entityId: ctx.user.id,
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
