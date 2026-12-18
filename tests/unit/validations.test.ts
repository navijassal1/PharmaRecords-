import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loginSchema,
  recordCreateSchema,
  recordUpdateSchema,
  storageConfigSchema,
  createStoreSchema,
  contextSwitchSchema,
} from "../../src/lib/validations";

test("loginSchema accepts valid, rejects bad email", () => {
  assert.ok(loginSchema.safeParse({ email: "a@b.com", password: "x" }).success);
  assert.ok(!loginSchema.safeParse({ email: "nope", password: "x" }).success);
});

test("recordCreateSchema requires name, mobile and 12-digit aadhaar", () => {
  assert.ok(
    recordCreateSchema.safeParse({
      customerName: "A",
      mobileNumber: "+919876543210",
      aadhaarNumber: "1234 5678 9012",
    }).success,
  );
  assert.ok(
    !recordCreateSchema.safeParse({
      customerName: "A",
      mobileNumber: "+919876543210",
      aadhaarNumber: "12345",
    }).success,
  );
  assert.ok(
    !recordCreateSchema.safeParse({ customerName: "", mobileNumber: "123", aadhaarNumber: "123456789012" }).success,
  );
  assert.ok(
    !recordCreateSchema.safeParse({ customerName: "A", mobileNumber: "abc!", aadhaarNumber: "123456789012" }).success,
  );
});

test("recordUpdateSchema allows partial updates", () => {
  assert.ok(recordUpdateSchema.safeParse({}).success);
  assert.ok(recordUpdateSchema.safeParse({ description: null }).success);
});

test("store slug must be kebab-case", () => {
  assert.ok(createStoreSchema.safeParse({ name: "Med Store", slug: "med-store", adminEmail: "a@b.com" }).success);
  assert.ok(!createStoreSchema.safeParse({ name: "Med Store", slug: "Med_Store!", adminEmail: "a@b.com" }).success);
});

test("contextSwitchSchema requires uuid storeId", () => {
  assert.ok(contextSwitchSchema.safeParse({ storeId: crypto.randomUUID() }).success);
  assert.ok(!contextSwitchSchema.safeParse({ storeId: "not-a-uuid" }).success);
});

test("storageConfigSchema requires all fields", () => {
  assert.ok(
    storageConfigSchema.safeParse({ cloudName: "c", apiKey: "k", apiSecret: "s" }).success,
  );
  assert.ok(!storageConfigSchema.safeParse({ cloudName: "c", apiKey: "k" }).success);
});
