import { eq, and, isNull, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { mfaChallenges, users } from "@/db/schema";
import { decryptSecret, encryptSecret } from "@/lib/encryption";
import { MFA_CHALLENGE_TTL_MS, MFA_COOKIE } from "@/lib/env";
import { newId, randomToken, sha256, verifyTotp } from "@/lib/crypto";
import { HttpError } from "@/lib/tenant";
import type { SessionUser } from "./session";

export async function createMfaChallenge(userId: string): Promise<string> {
  const token = randomToken(32);
  const now = new Date();
  await db.insert(mfaChallenges).values({
    id: newId(),
    userId,
    challengeTokenHash: sha256(token),
    expiresAt: new Date(now.getTime() + MFA_CHALLENGE_TTL_MS),
    createdAt: now,
  });
  const jar = await cookies();
  jar.set(MFA_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(now.getTime() + MFA_CHALLENGE_TTL_MS),
  });
  return token;
}

export async function consumeMfaChallenge(token: string): Promise<SessionUser | null> {
  const rows = await db
    .select({ challenge: mfaChallenges, user: users })
    .from(mfaChallenges)
    .innerJoin(users, eq(mfaChallenges.userId, users.id))
    .where(
      and(
        eq(mfaChallenges.challengeTokenHash, sha256(token)),
        isNull(mfaChallenges.consumedAt),
        gt(mfaChallenges.expiresAt, new Date()),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row || row.user.status !== "active") return null;
  await db
    .update(mfaChallenges)
    .set({ consumedAt: new Date() })
    .where(eq(mfaChallenges.id, row.challenge.id));
  return row.user;
}

export function userMfaSecret(user: SessionUser): string | null {
  if (!user.mfaSecretEnc) return null;
  try {
    return decryptSecret(user.mfaSecretEnc, "v1");
  } catch {
    return null;
  }
}

export function storeMfaSecret(userId: string, secretB32: string) {
  return db
    .update(users)
    .set({ mfaSecretEnc: encryptSecret(secretB32).ciphertext, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export function confirmMfa(userId: string) {
  return db
    .update(users)
    .set({ mfaEnabled: "1", updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export { verifyTotp };
export { HttpError };
