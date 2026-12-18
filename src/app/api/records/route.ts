import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, like, lte, or, sql, asc } from "drizzle-orm";
import { db } from "@/db";
import { customerRecords } from "@/db/schema";
import { handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { requireTenantContext, HttpError } from "@/lib/tenant";
import { recordScope } from "@/lib/records";
import { recordCreateSchema, recordListQuerySchema, parseBody } from "@/lib/validations";
import { validateImageUpload, cloudinaryProvider } from "@/lib/cloudinary/provider";
import { encryptSecret, lookupHash } from "@/lib/encryption";
import { audit } from "@/lib/audit";
import { newId } from "@/lib/crypto";

function serialize(r: typeof customerRecords.$inferSelect, role: string) {
  const base = {
    id: r.id,
    customerName: r.customerName,
    mobileNumber: r.mobileNumber,
    description: r.description,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    createdBy: role === "store_admin" ? r.createdBy : undefined,
  };
  return base;
}

export async function GET(req: NextRequest) {
  try {
    const t = await requireTenantContext();
    const url = new URL(req.url);
    const q = recordListQuerySchema.parse(Object.fromEntries(url.searchParams));

    const conditions = [recordScope(t.storeId)!];
    if (t.role === "chemist") {
      conditions.push(eq(customerRecords.createdBy, t.ctx.user.id));
    }
    if (q.q) {
      const term = `%${q.q.replace(/[%_]/g, "")}%`;
      const digits = q.q.replace(/\D/g, "");
      conditions.push(
        or(
          like(customerRecords.customerName, term),
          like(customerRecords.mobileNumber, term),
          ...(digits.length === 12
            ? [eq(customerRecords.customerReferenceLookupHash, lookupHash(digits))]
            : []),
        )!,
      );
    }
    if (q.from) conditions.push(gte(customerRecords.createdAt, new Date(q.from)));
    if (q.to) conditions.push(lte(customerRecords.createdAt, new Date(q.to)));

    const where = and(...conditions);
    const orderBy =
      q.sort === "oldest"
        ? asc(customerRecords.createdAt)
        : q.sort === "name"
          ? asc(customerRecords.customerName)
          : desc(customerRecords.createdAt);

    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(customerRecords)
        .where(where)
        .orderBy(orderBy, asc(customerRecords.id))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db
        .select({ n: sql<number>`count(*)` })
        .from(customerRecords)
        .where(where),
    ]);
    const total = Number(countRows[0]?.n ?? 0);

    return NextResponse.json({
      records: rows.map((r) => serialize(r, t.role)),
      total,
      page: q.page,
      pageSize: q.pageSize,
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin", "chemist"] });
    enforceRateLimit(`record-create:${t.storeId}:${t.ctx.user.id}`, 60, 60_000);

    const form = await req.formData();
    const file = form.get("bill");
    if (!(file instanceof File)) throw new HttpError(400, "Bill image is required");
    const upload = await validateImageUpload(file);

    const fields = {
      customerName: form.get("customerName"),
      mobileNumber: form.get("mobileNumber"),
      aadhaarNumber: form.get("aadhaarNumber"),
      description: form.get("description") ?? undefined,
    };
    const data = parseBody(recordCreateSchema, {
      customerName: fields.customerName,
      mobileNumber: fields.mobileNumber,
      aadhaarNumber: fields.aadhaarNumber,
      description: fields.description || undefined,
    });

    // client-supplied store/creator fields are never read — tenant comes from session
    const recordId = newId();
    const asset = await cloudinaryProvider.uploadBill(t.storeId, upload, recordId);

    const aadhaarCipher = encryptSecret(data.aadhaarNumber);
    const now = new Date();
    try {
      await db.insert(customerRecords).values({
        id: recordId,
        storeId: t.storeId,
        customerName: data.customerName,
        mobileNumber: data.mobileNumber,
        customerReferenceCiphertext: aadhaarCipher.ciphertext,
        customerReferenceLookupHash: lookupHash(data.aadhaarNumber),
        billCloudinaryId: asset.assetId,
        description: data.description ?? null,
        createdBy: t.ctx.user.id,
        createdAt: now,
        updatedAt: now,
      });
    } catch (e) {
      // orphan-asset cleanup: DB failed after upload succeeded
      await cloudinaryProvider.deleteBill(t.storeId, asset.publicId).catch(() => {});
      throw e;
    }

    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "record.create",
      entityType: "customer_record",
      entityId: recordId,
      ip: meta.ip,
    });
    return NextResponse.json({ id: recordId }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
