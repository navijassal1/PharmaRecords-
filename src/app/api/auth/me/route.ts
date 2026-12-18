import { NextResponse } from "next/server";
import { requireAuth, handleError } from "@/lib/api";
import { isPlatformAdmin } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/types";

export async function GET() {
  try {
    const ctx = await requireAuth();
    return NextResponse.json({
      user: {
        id: ctx.user.id,
        email: ctx.user.email,
        status: ctx.user.status,
        isPlatformAdmin: isPlatformAdmin(ctx.user),
        mfaEnabled: ctx.user.mfaEnabled === "1",
      },
      memberships: ctx.memberships
        .filter((m) => m.status === "active")
        .map((m) => ({
          storeId: m.storeId,
          storeName: m.store.name,
          storeStatus: m.store.status,
          role: m.role,
          roleLabel: ROLE_LABELS[m.role] ?? m.role,
          active: m.storeId === ctx.session.activeStoreId,
        })),
      activeStoreId: ctx.session.activeStoreId,
    });
  } catch (e) {
    return handleError(e);
  }
}
