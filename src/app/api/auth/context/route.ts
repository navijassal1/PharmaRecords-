import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { requireAuth, handleError, requestMeta } from "@/lib/api";
import { contextSwitchSchema, parseBody } from "@/lib/validations";
import { notFound } from "@/lib/tenant";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAuth();
    const body = await req.json().catch(() => null);
    const { storeId } = parseBody(contextSwitchSchema, body);

    const member = ctx.memberships.find((m) => m.storeId === storeId);
    // non-disclosing if not a member
    if (!member || member.status !== "active" || member.store.status !== "active") {
      notFound();
    }
    await db
      .update(sessions)
      .set({ activeStoreId: storeId })
      .where(eq(sessions.id, ctx.session.id));
    const meta = await requestMeta();
    await audit({
      actorId: ctx.user.id,
      storeId,
      action: "auth.context_switch",
      entityType: "session",
      entityId: ctx.session.id,
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true, storeId });
  } catch (e) {
    return handleError(e);
  }
}
