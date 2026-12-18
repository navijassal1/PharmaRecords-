import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cloudinaryConfigs } from "@/db/schema";
import { handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { requireTenantContext } from "@/lib/tenant";
import { cloudinaryProvider } from "@/lib/cloudinary/provider";
import { audit } from "@/lib/audit";

// Verify credentials server-side before marking connection active.
export async function POST() {
  try {
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin"] });
    enforceRateLimit(`storage-test:${t.storeId}`, 10, 60_000);

    const ok = await cloudinaryProvider.testConnection(t.storeId);
    await db
      .update(cloudinaryConfigs)
      .set({
        status: ok ? "active" : "disabled",
        verifiedAt: ok ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(cloudinaryConfigs.storeId, t.storeId));
    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "storage.config.test",
      entityType: "cloudinary_config",
      entityId: t.storeId,
      changes: { ok },
      ip: meta.ip,
    });
    return NextResponse.json({ ok });
  } catch (e) {
    return handleError(e);
  }
}
