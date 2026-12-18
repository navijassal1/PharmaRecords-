/**
 * Seed script: creates the initial Platform Super Admin.
 * Usage: SUPER_ADMIN_EMAIL=admin@example.com SUPER_ADMIN_PASSWORD='...' npm run db:seed
 */
import { db } from "../src/db";
import { users } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth/password";
import { eq } from "drizzle-orm";
import { newId } from "../src/lib/crypto";

async function main() {
  const email = (process.env.SUPER_ADMIN_EMAIL ?? "").toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) {
    throw new Error("Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD (min 10 chars)");
  }
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    console.log("Super admin already exists:", email);
    return;
  }
  const now = new Date();
  await db.insert(users).values({
    id: newId(),
    email,
    passwordHash: await hashPassword(password),
    status: "active",
    isPlatformAdmin: "1",
    createdAt: now,
    updatedAt: now,
  });
  console.log("Platform Super Admin created:", email);
  console.log("Log in, then enroll MFA at /platform/setup-mfa before using platform routes.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
