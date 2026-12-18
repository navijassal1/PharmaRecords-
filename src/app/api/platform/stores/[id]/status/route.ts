import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { medicalStores, sessions, storeMembers } from "@/db/schema";
import { requirePlatformAdminMfa, handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { notFound } from "@/lib/tenant";
import { updateStoreStatusSchema, parseBody } from "@/lib/validations";
import { audit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePlatformAdminMfa();
    const meta = await requestMeta();
    enforceRateLimit(`platform-store-status:${ctx.user.id}`, 20, 60_000);
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const { status } = parseBody(updateStoreStatusSchema, body);

    const rows = await db.select().from(medicalStores).where(eq(medicalStores.id, id)).limit(1);
    if (!rows[0]) notFound();
    const prev = rows[0].status;
    if (prev === status) return NextResponse.json({ ok: true, status });

    await db
      .update(medicalStores)
      .set({ status, updatedAt: new Date() })
      .where(eq(medicalStores.id, id));

    // suspension enforcement: revoke sessions of members ONLY while they are
    // active on this store — sessions in other stores must survive.
    if (status === "suspended" || status === "closed") {
      const memberUserIds = (
        await db
          .select({ userId: storeMembers.userId })
          .from(storeMembers)
          .where(eq(storeMembers.storeId, id))
      ).map((m) => m.userId);
      if (memberUserIds.length) {
        await db
          .update(sessions)
          .set({ revokedAt: new Date() })
          .where(and(inArray(sessions.userId, memberUserIds), eq(sessions.activeStoreId, id)));
      }
    }

    await audit({
      storeId: id,
      actorId: ctx.user.id,
      action: `platform.store.status.${status}`,
      entityType: "medical_store",
      entityId: id,
      changes: { from: prev, to: status },
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true, status });
  } catch (e) {
    return handleError(e);
  }
}
