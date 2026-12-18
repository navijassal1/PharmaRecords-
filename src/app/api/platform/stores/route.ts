import { NextRequest, NextResponse } from "next/server";
import { count, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { medicalStores, storeMembers, users } from "@/db/schema";
import { requirePlatformAdminMfa, handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { createStoreSchema, parseBody } from "@/lib/validations";
import { hashPassword } from "@/lib/auth/password";
import { createSetupToken } from "@/lib/auth/setup-token";
import { audit } from "@/lib/audit";
import { newId, randomBytes } from "@/lib/crypto";
import { HttpError } from "@/lib/tenant";

export async function GET() {
  try {
    const ctx = await requirePlatformAdminMfa();
    enforceRateLimit(`platform-stores-list:${ctx.user.id}`, 60, 60_000);
    const rows = await db.select().from(medicalStores).orderBy(desc(medicalStores.createdAt)).limit(500);
    // operational metadata only — no customer data
    const counts = await db
      .select({ storeId: storeMembers.storeId, n: count() })
      .from(storeMembers)
      .where(ne(storeMembers.status, "disabled"))
      .groupBy(storeMembers.storeId);
    const memberCount = new Map<string, number>(counts.map((c) => [c.storeId, Number(c.n)]));
    return NextResponse.json({
      stores: rows.map((s) => ({ ...s, memberCount: memberCount.get(s.id) ?? 0 })),
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePlatformAdminMfa();
    const meta = await requestMeta();
    enforceRateLimit(`platform-store-create:${meta.ip ?? "unknown"}`, 20, 60_000);
    const body = await req.json().catch(() => null);
    const data = parseBody(createStoreSchema, body);

    const existing = await db
      .select({ id: medicalStores.id })
      .from(medicalStores)
      .where(eq(medicalStores.slug, data.slug))
      .limit(1);
    if (existing[0]) throw new HttpError(409, "Slug already in use");

    // global email uniqueness: reuse existing user or create invited user
    const email = data.adminEmail.toLowerCase();
    const userRows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const existingUser = userRows[0];
    if (existingUser?.status === "disabled") {
      throw new HttpError(403, "This email belongs to a disabled account");
    }
    let userId = existingUser?.id;
    const now = new Date();

    if (!userId) {
      userId = newId();
      await db.insert(users).values({
        id: userId,
        email,
        // random unusable hash until setup completes
        passwordHash: await hashPassword(randomBytes(32).toString("hex")),
        status: "invited",
        isPlatformAdmin: "0",
        createdAt: now,
        updatedAt: now,
      });
    }

    const storeId = newId();
    await db.insert(medicalStores).values({
      id: storeId,
      name: data.name,
      slug: data.slug,
      status: "active",
      // Default: 2 seats = the store admin + 1 chemist. NULL would be unlimited.
      memberLimit: data.memberLimit ?? 2,
      createdAt: now,
      updatedAt: now,
    });
    // Same rule as store-user creation: member is "invited" only when the
    // user has never set a password; an active user joins directly.
    const memberStatus = existingUser?.status === "active" ? "active" : "invited";
    const setupToken = memberStatus === "invited" ? await createSetupToken(userId) : null;
    await db.insert(storeMembers).values({
      id: newId(),
      storeId,
      userId,
      role: "store_admin",
      status: memberStatus,
      createdAt: now,
      updatedAt: now,
    });

    await audit({
      storeId,
      actorId: ctx.user.id,
      action: "platform.store.create",
      entityType: "medical_store",
      entityId: storeId,
      ip: meta.ip,
    });

    return NextResponse.json(
      {
        store: { id: storeId, name: data.name, slug: data.slug, status: "active" },
        adminUserId: userId,
        setupToken, // share securely with the store admin; single-use, 72h
      },
      { status: 201 },
    );
  } catch (e) {
    return handleError(e);
  }
}
