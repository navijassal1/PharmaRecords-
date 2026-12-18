import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { storeMembers, users } from "@/db/schema";
import { handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { requireTenantContext, HttpError } from "@/lib/tenant";
import { createStoreUserSchema, parseBody } from "@/lib/validations";
import { hashPassword } from "@/lib/auth/password";
import { createSetupToken } from "@/lib/auth/setup-token";
import { audit } from "@/lib/audit";
import { assertSeatAvailable } from "@/lib/seats";
import { newId, randomBytes } from "@/lib/crypto";

export async function GET() {
  try {
    const t = await requireTenantContext({ roles: ["store_admin"] });
    const rows = await db
      .select({ member: storeMembers, user: users })
      .from(storeMembers)
      .innerJoin(users, eq(storeMembers.userId, users.id))
      .where(eq(storeMembers.storeId, t.storeId))
      .limit(500);
    return NextResponse.json({
      users: rows.map((r) => ({
        id: r.member.id,
        userId: r.user.id,
        email: r.user.email,
        role: r.member.role,
        status: r.member.status,
        userStatus: r.user.status,
        createdAt: r.member.createdAt,
      })),
    });
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin"] });
    enforceRateLimit(`store-user-create:${t.storeId}`, 30, 60_000);
    const body = await req.json().catch(() => null);
    const data = parseBody(createStoreUserSchema, body);

    const email = data.email.toLowerCase();
    const now = new Date();
    const userRows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const existingUser = userRows[0];
    if (existingUser?.status === "disabled") {
      throw new HttpError(403, "This email belongs to a disabled account");
    }
    let userId = existingUser?.id;
    let setupToken: string | null = null;

    if (!userId) {
      userId = newId();
      await db.insert(users).values({
        id: userId,
        email,
        passwordHash: await hashPassword(randomBytes(32).toString("hex")),
        status: "invited",
        isPlatformAdmin: "0",
        createdAt: now,
        updatedAt: now,
      });
    }

    const existing = await db
      .select()
      .from(storeMembers)
      .where(and(eq(storeMembers.storeId, t.storeId), eq(storeMembers.userId, userId)))
      .limit(1);
    if (existing[0]) throw new HttpError(409, "User is already a member of this store");

    await assertSeatAvailable(t.store, t.storeId);

    // Member status follows the user's global state — same rule as store
    // creation: only users who never set a password stay "invited".
    const memberStatus = existingUser?.status === "active" ? "active" : "invited";
    if (memberStatus === "invited") {
      setupToken = await createSetupToken(userId);
    }

    const memberId = newId();
    await db.insert(storeMembers).values({
      id: memberId,
      storeId: t.storeId,
      userId,
      role: data.role,
      status: memberStatus,
      createdAt: now,
      updatedAt: now,
    });
    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "store.user.create",
      entityType: "store_member",
      entityId: memberId,
      changes: { role: data.role, email, memberStatus },
      ip: meta.ip,
    });
    return NextResponse.json(
      { member: { id: memberId, userId, email, role: data.role, status: memberStatus }, setupToken },
      { status: 201 },
    );
  } catch (e) {
    return handleError(e);
  }
}
