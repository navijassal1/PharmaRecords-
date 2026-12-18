import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { customerRecords } from "@/db/schema";

/** Base WHERE conditions for live records in a store (optionally one creator's). */
export function recordScope(storeId: string, createdBy?: string) {
  return and(
    eq(customerRecords.storeId, storeId),
    isNull(customerRecords.deletedAt),
    ...(createdBy ? [eq(customerRecords.createdBy, createdBy)] : []),
  );
}

/**
 * Fetch a non-deleted customer record scoped to a store.
 * Returns null for cross-tenant and missing ids (non-disclosing) —
 * callers decide how to render the 404 (API HttpError vs page notFound()).
 * Pass createdBy to additionally scope to the record's creator (chemist view).
 */
export async function findStoreRecord(id: string, storeId: string, createdBy?: string) {
  const rows = await db
    .select()
    .from(customerRecords)
    .where(and(eq(customerRecords.id, id), recordScope(storeId, createdBy)))
    .limit(1);
  return rows[0] ?? null;
}
