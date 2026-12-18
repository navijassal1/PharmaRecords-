import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { passwordResetTokens } from "@/db/schema";
import { newId, randomToken, sha256 } from "@/lib/crypto";

const SETUP_TOKEN_TTL_MS = 1000 * 60 * 60 * 72; // 72 hours

/** Mint a one-time password/setup token for an invited user.
 *  Any previous unused tokens are invalidated — only the newest link works. */
export async function createSetupToken(userId: string): Promise<string> {
  await db
    .delete(passwordResetTokens)
    .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
  const token = randomToken(24);
  await db.insert(passwordResetTokens).values({
    id: newId(),
    userId,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + SETUP_TOKEN_TTL_MS),
    createdAt: new Date(),
  });
  return token;
}
