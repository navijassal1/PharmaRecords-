import { test } from "node:test";
import assert from "node:assert/strict";
import {
  base32Encode,
  base32Decode,
  randomToken,
  sha256,
  safeEqual,
  totpCode,
  verifyTotp,
  newId,
} from "../../src/lib/crypto";

test("base32 roundtrip", () => {
  const buf = Buffer.from("hello world, this is a test!");
  const enc = base32Encode(buf);
  assert.deepEqual(base32Decode(enc), buf);
});

test("randomToken is unique and hex", () => {
  const a = randomToken();
  const b = randomToken();
  assert.notEqual(a, b);
  assert.match(a, /^[0-9a-f]{64}$/);
});

test("sha256 deterministic", () => {
  assert.equal(sha256("abc"), sha256("abc"));
  assert.notEqual(sha256("abc"), sha256("abd"));
});

test("safeEqual", () => {
  assert.ok(safeEqual("same", "same"));
  assert.ok(!safeEqual("same", "different"));
  assert.ok(!safeEqual("same", "same!"));
});

test("newId is uuid", () => {
  assert.match(newId(), /^[0-9a-f-]{36}$/);
});

test("totpCode produces 6 digits and verifyTotp accepts current code", () => {
  const secret = base32Encode(Buffer.from("0123456789abcdef0123"));
  const code = totpCode(secret);
  assert.match(code, /^\d{6}$/);
  assert.ok(verifyTotp(secret, code));
  assert.ok(!verifyTotp(secret, "000000") || code === "000000");
  assert.ok(!verifyTotp(secret, "abcdef"));
});
