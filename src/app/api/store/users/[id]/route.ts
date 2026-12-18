import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, storeMembers, users } from "@/db/schema";
import { handleError, requestMeta } from "@/lib/api";
import { requireTenantContext, notFound, HttpError } from "@/lib/tenant";
import { updateStoreUserSchema, parseBody } from "@/lib/validations";
import { audit } from "@/lib/audit";
import { assertSeatAvailable } from "@/lib/seats";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const meta = await requestMeta();
    const t = await requireTenantContext({ roles: ["store_admin"] });
    const { id } = await params; // membership id

    const rows = await db
      .select({ member: storeMembers, user: users })
      .from(storeMembers)
      .innerJoin(users, eq(storeMembers.userId, users.id))
      .where(and(eq(storeMembers.id, id), eq(storeMembers.storeId, t.storeId)))
      .limit(1);
    const row = rows[0];
    // non-disclosing for cross-tenant membership ids
    if (!row) notFound();
    if (row.user.isPlatformAdmin === "1") throw new HttpError(403, "Cannot modify platform admin");

    const body = await req.json().catch(() => null);
    const data = parseBody(updateStoreUserSchema, body);

    // guard: cannot disable/demote the only active store_admin
    if ((data.status === "disabled" || data.role === "chemist") && row.member.role === "store_admin" && row.member.status === "active") {
      const admins = await db
        .select({ id: storeMembers.id })
        .from(storeMembers)
        .where(
          and(
            eq(storeMembers.storeId, t.storeId),
            eq(storeMembers.role, "store_admin"),
            eq(storeMembers.status, "active"),
          ),
        );
      const others = admins.filter((a) => a.id !== id);
      if (others.length === 0) {
        throw new HttpError(400, "Cannot remove the last active store admin");
      }
    }

    const changes: Record<string, unknown> = {};
    if (data.status) {
      if (data.status === "disabled") {
        // Membership-level disable only — never touch the global user account,
        // otherwise one store could lock a user out of every other store.
        await db
          .update(storeMembers)
          .set({ status: "disabled", updatedAt: new Date() })
          .where(eq(storeMembers.id, id));
        // Revoke only sessions currently active on THIS store.
        await db
          .update(sessions)
          .set({ revokedAt: new Date() })
          .where(
            and(eq(sessions.userId, row.member.userId), eq(sessions.activeStoreId, t.storeId)),
          );
        changes.status = "disabled";
      } else {
        // Re-activating a disabled member consumes a seat again.
        if (row.member.status === "disabled") {
          await assertSeatAvailable(t.store, t.storeId);
        }
        // "active" request resolves to the correct member state:
        // - user never activated (invited) or legacy-disabled account -> "invited"
        //   (they must set a password via a fresh setup link)
        // - otherwise -> "active"
        const memberStatus =
          row.user.status === "invited" || row.user.status === "disabled" ? "invited" : "active";
        await db
          .update(storeMembers)
          .set({ status: memberStatus, updatedAt: new Date() })
          .where(eq(storeMembers.id, id));
        // Repair legacy rows disabled before this fix (only this feature ever
        // set users.status="disabled") — send them back through setup.
        if (row.user.status === "disabled") {
          await db
            .update(users)
            .set({ status: "invited", updatedAt: new Date() })
            .where(eq(users.id, row.member.userId));
        }
        changes.status = memberStatus;
      }
    }
    if (data.role) {
      await db.update(storeMembers).set({ role: data.role, updatedAt: new Date() }).where(eq(storeMembers.id, id));
      changes.role = data.role;
    }

    await audit({
      storeId: t.storeId,
      actorId: t.ctx.user.id,
      action: "store.user.update",
      entityType: "store_member",
      entityId: id,
      changes,
      ip: meta.ip,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
