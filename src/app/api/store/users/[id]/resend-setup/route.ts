import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { storeMembers, users } from "@/db/schema";
import { handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { requireTenantContext, notFound, HttpError } from "@/lib/tenant";
import { createSetupToken } from "@/lib/auth/setup-token";
import { audit } from "@/lib/audit";

// Regenerate the one-time setup link for an invited store member.
// Older unused links are invalidated; only the newest one works.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params; // membership id
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin"] });
    enforceRateLimit(`setup-resend:${t.storeId}`, 20, 60_000);

    const rows = await db
      .select({ member: storeMembers, user: users })
      .from(storeMembers)
      .innerJoin(users, eq(storeMembers.userId, users.id))
      .where(and(eq(storeMembers.id, id), eq(storeMembers.storeId, t.storeId)))
      .limit(1);
    const row = rows[0];
    if (!row) notFound();
    if (row.member.status !== "invited" || row.user.status !== "invited") {
      throw new HttpError(400, "User has already activated their account");
    }

    const setupToken = await createSetupToken(row.user.id);
    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "store.user.setup_link_resend",
      entityType: "store_member",
      entityId: id,
      ip: meta.ip,
    });
    return NextResponse.json({ setupToken });
  } catch (e) {
    return handleError(e);
  }
}
