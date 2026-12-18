import { NextRequest, NextResponse } from "next/server";
import { requirePlatformAdminMfa, handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { HttpError, notFound } from "@/lib/tenant";
import { findStoreRecord } from "@/lib/records";
import { decryptAadhaar } from "@/lib/encryption";
import { audit } from "@/lib/audit";
import { z } from "zod";

const querySchema = z.object({
  storeId: z.string().uuid(),
  reason: z.string().trim().min(5).max(500),
});

// Privileged cross-store record access — audited, MFA-gated, reason required.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requirePlatformAdminMfa();
    const meta = await requestMeta();
    enforceRateLimit(`platform-record-view:${ctx.user.id}`, 30, 60_000);

    const { id } = await params;
    const url = new URL(req.url);
    const parsed = querySchema.safeParse({
      storeId: url.searchParams.get("storeId"),
      reason: url.searchParams.get("reason"),
    });
    if (!parsed.success) throw new HttpError(400, "storeId and reason are required");

    const r = await findStoreRecord(id, parsed.data.storeId);
    if (!r) notFound();

    await audit({
      storeId: r.storeId,
      actorId: ctx.user.id,
      action: "platform.record.view",
      entityType: "customer_record",
      entityId: r.id,
      changes: { reason: parsed.data.reason },
      ip: meta.ip,
    });

    const aadhaarNumber = decryptAadhaar(r.customerReferenceCiphertext);
    return NextResponse.json({
      record: {
        id: r.id,
        storeId: r.storeId,
        customerName: r.customerName,
        mobileNumber: r.mobileNumber,
        aadhaarNumber,
        description: r.description,
        createdAt: r.createdAt,
      },
    });
  } catch (e) {
    return handleError(e);
  }
}
