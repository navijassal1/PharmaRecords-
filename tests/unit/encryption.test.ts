import { test } from "node:test";
import assert from "node:assert/strict";
import { encryptSecret, decryptSecret, lookupHash, currentKeyVersion } from "../../src/lib/encryption";

// ENCRYPTION_KEY is read lazily inside encrypt/decrypt, so .env or a
// pre-set value applies; fall back to a test key if unset.
process.env.ENCRYPTION_KEY ??=
  "0".repeat(63) + "1";

test("encrypt/decrypt roundtrip", () => {
  const secret = "cloudinary-api-secret-123!";
  const { ciphertext, keyVersion } = encryptSecret(secret);
  assert.notEqual(ciphertext, secret);
  assert.equal(currentKeyVersion(), keyVersion);
  assert.equal(decryptSecret(ciphertext, keyVersion), secret);
});

test("different encryptions differ (random IV)", () => {
  const a = encryptSecret("same").ciphertext;
  const b = encryptSecret("same").ciphertext;
  assert.notEqual(a, b);
});

test("tampered ciphertext fails auth tag", () => {
  const { ciphertext, keyVersion } = encryptSecret("secret");
  const buf = Buffer.from(ciphertext, "base64");
  buf[20] ^= 0xff;
  assert.throws(() => decryptSecret(buf.toString("base64"), keyVersion));
});

test("lookupHash is stable, normalized, and keyed", () => {
  assert.equal(lookupHash("  ABC-123 "), lookupHash("abc-123"));
  assert.notEqual(lookupHash("abc-123"), lookupHash("abc-124"));
});
