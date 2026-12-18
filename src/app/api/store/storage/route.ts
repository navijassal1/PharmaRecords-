import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cloudinaryConfigs } from "@/db/schema";
import { handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { requireTenantContext } from "@/lib/tenant";
import { storageConfigSchema, parseBody } from "@/lib/validations";
import { encryptSecret } from "@/lib/encryption";
import { audit } from "@/lib/audit";
import { newId } from "@/lib/crypto";

// Masked status only — API secret is never returned.
export async function GET() {
  try {
    const t = await requireTenantContext({ roles: ["store_admin"] });
    const rows = await db
      .select()
      .from(cloudinaryConfigs)
      .where(eq(cloudinaryConfigs.storeId, t.storeId))
      .limit(1);
    const cfg = rows[0];
    if (!cfg) return NextResponse.json({ configured: false });
    return NextResponse.json({
      configured: true,
      cloudName: cfg.cloudName,
      apiKey: cfg.apiKey,
      status: cfg.status,
      verifiedAt: cfg.verifiedAt,
      hasSecret: true,
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin"] });
    enforceRateLimit(`storage-save:${t.storeId}`, 20, 60_000);
    const body = await req.json().catch(() => null);
    const data = parseBody(storageConfigSchema, body);

    const enc = encryptSecret(data.apiSecret);
    const now = new Date();
    const existing = await db
      .select({ id: cloudinaryConfigs.id })
      .from(cloudinaryConfigs)
      .where(eq(cloudinaryConfigs.storeId, t.storeId))
      .limit(1);

    const values = {
      cloudName: data.cloudName,
      apiKey: data.apiKey,
      encryptedSecret: enc.ciphertext,
      keyVersion: enc.keyVersion,
      status: "pending" as const,
      verifiedAt: null,
      updatedAt: now,
    };
    if (existing[0]) {
      await db.update(cloudinaryConfigs).set(values).where(eq(cloudinaryConfigs.id, existing[0].id));
    } else {
      await db.insert(cloudinaryConfigs).values({
        id: newId(),
        storeId: t.storeId,
        createdAt: now,
        ...values,
      });
    }
    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "storage.config.update",
      entityType: "cloudinary_config",
      entityId: t.storeId,
      changes: { cloudName: data.cloudName, apiKey: data.apiKey }, // secret never logged
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true, status: "pending" });
  } catch (e) {
    return handleError(e);
  }
}
