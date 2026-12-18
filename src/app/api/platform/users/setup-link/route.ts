import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requirePlatformAdminMfa, handleError, requestMeta, enforceRateLimit } from "@/lib/api";
import { notFound, HttpError } from "@/lib/tenant";
import { createSetupToken } from "@/lib/auth/setup-token";
import { audit } from "@/lib/audit";
import { parseBody } from "@/lib/validations";

const bodySchema = z.object({ userId: z.string().uuid() });

// Regenerate a one-time setup link for an invited user (e.g. a store admin
// whose link was lost). MFA-gated and audited.
export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePlatformAdminMfa();
    const meta = await requestMeta();
    enforceRateLimit("platform-setup-link", 30, 60_000);
    const body = await req.json().catch(() => null);
    const { userId } = parseBody(bodySchema, body);

    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const user = rows[0];
    if (!user) notFound();
    if (user.status !== "invited") {
      throw new HttpError(400, "User has already activated their account");
    }

    const setupToken = await createSetupToken(user.id);
    await audit({
      actorId: ctx.user.id,
      action: "platform.user.setup_link",
      entityType: "user",
      entityId: user.id,
      ip: meta.ip,
    });
    return NextResponse.json({ setupToken });
  } catch (e) {
    return handleError(e);
  }
}
