import { cookies, headers } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, storeMembers, medicalStores } from "@/db/schema";
import { randomToken, sha256, newId } from "@/lib/crypto";
import { SESSION_COOKIE, SESSION_TTL_MS } from "@/lib/env";

export type SessionUser = typeof users.$inferSelect;
export type Membership = typeof storeMembers.$inferSelect;

export interface AuthContext {
  session: typeof sessions.$inferSelect;
  user: SessionUser;
  memberships: (Membership & { store: typeof medicalStores.$inferSelect })[];
}

export async function createSession(
  userId: string,
  opts: { activeStoreId?: string | null; ip?: string; userAgent?: string } = {},
): Promise<string> {
  const token = randomToken(32);
  const now = new Date();
  await db.insert(sessions).values({
    id: newId(),
    userId,
    tokenHash: sha256(token),
    activeStoreId: opts.activeStoreId ?? null,
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    createdAt: now,
    lastSeenAt: now,
    ip: opts.ip ?? null,
    userAgent: opts.userAgent?.slice(0, 500) ?? null,
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(now.getTime() + SESSION_TTL_MS),
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.tokenHash, sha256(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export async function revokeUserSessions(userId: string, exceptSessionId?: string) {
  const rows = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
  for (const r of rows) {
    if (r.id !== exceptSessionId) {
      await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, r.id));
    }
  }
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const now = new Date();
  const rows = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, sha256(token)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, now),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row || row.user.status === "disabled") return null;

  // refresh last_seen (throttled to once per minute)
  if (now.getTime() - row.session.lastSeenAt.getTime() > 60_000) {
    await db
      .update(sessions)
      .set({ lastSeenAt: now })
      .where(eq(sessions.id, row.session.id));
  }

  const memberships = await db
    .select({ member: storeMembers, store: medicalStores })
    .from(storeMembers)
    .innerJoin(medicalStores, eq(storeMembers.storeId, medicalStores.id))
    .where(eq(storeMembers.userId, row.user.id));

  return {
    session: row.session,
    user: row.user,
    memberships: memberships.map((m) => ({
      ...m.member,
      store: m.store,
    })),
  };
}

export async function requestMeta() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? undefined,
    userAgent: h.get("user-agent") ?? undefined,
  };
}

export function isPlatformAdmin(user: SessionUser): boolean {
  return user.isPlatformAdmin === "1";
}
