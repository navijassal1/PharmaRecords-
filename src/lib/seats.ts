import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { storeMembers } from "@/db/schema";
import { HttpError } from "@/lib/tenant";

/** Seats = members whose membership is not disabled (invited + active). */
export async function countStoreSeats(storeId: string): Promise<number> {
  const rows = await db
    .select({ n: count() })
    .from(storeMembers)
    .where(and(eq(storeMembers.storeId, storeId), ne(storeMembers.status, "disabled")));
  return Number(rows[0]?.n ?? 0);
}

/**
 * Throws 409 when the store's member limit is reached.
 * `memberLimit === null` means unlimited.
 */
export async function assertSeatAvailable(
  store: { memberLimit: number | null },
  storeId: string,
): Promise<void> {
  if (store.memberLimit == null) return;
  const used = await countStoreSeats(storeId);
  if (used >= store.memberLimit) {
    throw new HttpError(
      409,
      `Member limit reached (${used}/${store.memberLimit}). Ask the platform admin to increase the store's member limit.`,
    );
  }
}
