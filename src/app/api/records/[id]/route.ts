import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customerRecords } from "@/db/schema";
import { handleError, requestMeta } from "@/lib/api";
import { requireTenantContext, notFound } from "@/lib/tenant";
import { findStoreRecord } from "@/lib/records";
import { decryptAadhaar, encryptSecret, lookupHash } from "@/lib/encryption";
import { recordUpdateSchema, parseBody } from "@/lib/validations";
import { audit } from "@/lib/audit";

function canView(role: string, recordCreatedBy: string, userId: string) {
  return role === "store_admin" || recordCreatedBy === userId;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const t = await requireTenantContext();
    const { id } = await params;
    const r = await findStoreRecord(id, t.storeId);
    if (!r) notFound();
    if (!canView(t.role, r.createdBy, t.ctx.user.id)) notFound();

    const aadhaarNumber = t.role === "store_admin" ? decryptAadhaar(r.customerReferenceCiphertext) : undefined;
    return NextResponse.json({
      record: {
        id: r.id,
        customerName: r.customerName,
        mobileNumber: r.mobileNumber,
        aadhaarNumber,
        description: r.description,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        createdBy: t.role === "store_admin" ? r.createdBy : undefined,
      },
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin"] });
    const { id } = await params;
    const r = await findStoreRecord(id, t.storeId);
    if (!r) notFound();

    const body = await req.json().catch(() => null);
    const data = parseBody(recordUpdateSchema, body);

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (data.customerName !== undefined) updates.customerName = data.customerName;
    if (data.mobileNumber !== undefined) updates.mobileNumber = data.mobileNumber;
    if (data.description !== undefined) updates.description = data.description;
    if (data.aadhaarNumber !== undefined) {
      updates.customerReferenceCiphertext = encryptSecret(data.aadhaarNumber).ciphertext;
      updates.customerReferenceLookupHash = lookupHash(data.aadhaarNumber);
    }
    await db.update(customerRecords).set(updates).where(eq(customerRecords.id, r.id));

    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "record.update",
      entityType: "customer_record",
      entityId: r.id,
      changes: { fields: Object.keys(data) }, // field names only — no PII values
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin"] });
    const { id } = await params;
    const r = await findStoreRecord(id, t.storeId);
    if (!r) notFound();

    await db
      .update(customerRecords)
      .set({ deletedAt: new Date(), deletedBy: t.ctx.user.id, updatedAt: new Date() })
      .where(eq(customerRecords.id, r.id));

    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "record.soft_delete",
      entityType: "customer_record",
      entityId: r.id,
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
