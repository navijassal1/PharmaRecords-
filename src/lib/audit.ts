import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { newId } from "@/lib/crypto";

export interface AuditEntry {
  storeId?: string | null;
  actorId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  changes?: Record<string, unknown>;
  ip?: string;
}

export async function audit(entry: AuditEntry): Promise<void> {
  await db.insert(auditLogs).values({
    id: newId(),
    storeId: entry.storeId ?? null,
    actorId: entry.actorId ?? null,
    action: entry.action,
    entityType: entry.entityType ?? null,
    entityId: entry.entityId ?? null,
    changes: entry.changes ?? null,
    ip: entry.ip ?? null,
    createdAt: new Date(),
  });
}
