import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { env } from "./env";

// AES-256-GCM. Key material comes from ENCRYPTION_KEY (64 hex chars = 32 bytes),
// held outside MySQL. key_version column supports rotation.

function keyFor(version: string): Buffer {
  const raw = env("ENCRYPTION_KEY");
  const key = Buffer.from(raw, "hex");
  if (key.length !== 32) {
    throw new Error("ENCRYPTION_KEY must be 32 bytes (64 hex chars)");
  }
  // version is metadata; single active key for now, rotation adds a key map
  void version;
  return key;
}

export function currentKeyVersion(): string {
  return process.env.ENCRYPTION_KEY_VERSION ?? "v1";
}

export function encryptSecret(plaintext: string): { ciphertext: string; keyVersion: string } {
  const key = keyFor(currentKeyVersion());
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, tag, enc]).toString("base64");
  return { ciphertext: payload, keyVersion: currentKeyVersion() };
}

export function decryptSecret(ciphertextB64: string, keyVersion: string): string {
  const key = keyFor(keyVersion);
  const buf = Buffer.from(ciphertextB64, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

/** Decrypt a stored Aadhaar reference; returns null on missing/corrupt data. */
export function decryptAadhaar(ciphertext: string | null): string | null {
  if (!ciphertext) return null;
  try {
    return decryptSecret(ciphertext, "v1");
  } catch {
    return null;
  }
}

// Keyed lookup hash for exact-match search of sensitive identifiers.
export function lookupHash(value: string): string {
  const key = env("ENCRYPTION_KEY");
  return createHash("sha256").update(key + ":" + value.trim().toLowerCase()).digest("hex");
}
