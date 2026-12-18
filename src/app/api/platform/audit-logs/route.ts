import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { requirePlatformAdminMfa, handleError, enforceRateLimit } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePlatformAdminMfa();
    enforceRateLimit(`platform-audit-logs:${ctx.user.id}`, 60, 60_000);
    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = 25;

    const rows = await db
      .select({ log: auditLogs, actorEmail: users.email })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    return NextResponse.json({
      logs: rows.map((r) => ({
        id: r.log.id,
        storeId: r.log.storeId,
        action: r.log.action,
        entityType: r.log.entityType,
        entityId: r.log.entityId,
        actorEmail: r.actorEmail,
        createdAt: r.log.createdAt,
      })),
      page,
      pageSize,
    });
  } catch (e) {
    return handleError(e);
  }
}
