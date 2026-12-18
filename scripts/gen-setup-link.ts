import { createSetupToken } from "../src/lib/auth/setup-token";

async function main() {
  const userId = process.argv[2];
  if (!userId) throw new Error("usage: tsx scripts/gen-setup-link.ts <userId>");
  const t = await createSetupToken(userId);
  console.log(`http://localhost:3000/setup-password?token=${t}`);
}

main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
