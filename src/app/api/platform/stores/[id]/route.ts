import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { medicalStores } from "@/db/schema";
import { requirePlatformAdminMfa, handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { notFound } from "@/lib/tenant";
import { audit } from "@/lib/audit";
import { z } from "zod";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePlatformAdminMfa();
    enforceRateLimit(`platform-store-get:${ctx.user.id}`, 60, 60_000);
    const { id } = await params;
    const rows = await db.select().from(medicalStores).where(eq(medicalStores.id, id)).limit(1);
    if (!rows[0]) notFound();
    return NextResponse.json({ store: rows[0] });
  } catch (e) {
    return handleError(e);
  }
}

const patchSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  // null clears the limit (unlimited); otherwise min 1 seat — never negative.
  memberLimit: z.number().int().min(1).max(10000).nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePlatformAdminMfa();
    const meta = await requestMeta();
    enforceRateLimit(`platform-store-update:${ctx.user.id}`, 30, 60_000);
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const data = patchSchema.parse(body ?? {});
    const rows = await db.select().from(medicalStores).where(eq(medicalStores.id, id)).limit(1);
    if (!rows[0]) notFound();
    await db
      .update(medicalStores)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(medicalStores.id, id));
    await audit({
      storeId: id,
      actorId: ctx.user.id,
      action: "platform.store.update",
      entityType: "medical_store",
      entityId: id,
      changes: { fields: Object.keys(data) },
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
