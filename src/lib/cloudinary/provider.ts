import { v2 as cloudinary } from "cloudinary";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cloudinaryConfigs, medicalStores } from "@/db/schema";
import { decryptSecret } from "../encryption";
import { HttpError } from "../tenant";

export interface ValidatedUpload {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
}

export interface UploadedAsset {
  assetId: string;
  publicId: string;
  resourceType: string;
}

export interface StorageProvider {
  uploadBill(storeId: string, file: ValidatedUpload, recordId: string): Promise<UploadedAsset>;
  getAuthorizedDelivery(storeId: string, publicId: string): Promise<string>;
  deleteBill(storeId: string, publicId: string): Promise<void>;
  testConnection(storeId: string): Promise<boolean>;
  getUsage(storeId: string): Promise<CloudinaryUsage | null>;
}

export interface CloudinaryUsage {
  storage: { used: number; limit: number } | null; // GB
  bandwidth: { used: number; limit: number } | null; // GB
  requests: { used: number; limit: number } | null;
  derivedRequests: { used: number; limit: number } | null;
  plan: string;
}

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

export function validateImageUpload(file: File): Promise<ValidatedUpload> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_MIMES.has(file.type)) {
      reject(new HttpError(400, "Unsupported file type"));
      return;
    }
    if (file.size > MAX_BYTES) {
      reject(new HttpError(400, "File exceeds 5 MB limit"));
      return;
    }
    file
      .arrayBuffer()
      .then((buf) => {
        const buffer = Buffer.from(buf);
        // magic-byte sniffing — don't trust the declared MIME
        const ok =
          (file.type === "image/jpeg" && buffer[0] === 0xff && buffer[1] === 0xd8) ||
          (file.type === "image/png" &&
            buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) ||
          (file.type === "image/webp" &&
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP");
        if (!ok) {
          reject(new HttpError(400, "File content does not match an allowed image type"));
          return;
        }
        resolve({ buffer, mimeType: file.type, originalName: file.name });
      })
      .catch(() => reject(new HttpError(400, "Could not read uploaded file")));
  });
}

async function loadConfig(storeId: string, requireActive = true) {
  const rows = await db
    .select()
    .from(cloudinaryConfigs)
    .where(eq(cloudinaryConfigs.storeId, storeId))
    .limit(1);
  const cfg = rows[0];
  if (!cfg || (requireActive && cfg.status !== "active")) {
    throw new HttpError(503, "Store storage is not configured");
  }
  const apiSecret = decryptSecret(cfg.encryptedSecret, cfg.keyVersion);
  return {
    cloud_name: cfg.cloudName,
    api_key: cfg.apiKey,
    api_secret: apiSecret,
  };
}

// The cloudinary SDK keeps credentials in process-global config. Serialize all
// provider operations so per-store credentials can never interleave mid-request.
let queue: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

function applyConfig(cfg: { cloud_name: string; api_key: string; api_secret: string }) {
  cloudinary.config({ ...cfg, secure: true });
}

export const cloudinaryProvider: StorageProvider = {
  uploadBill(storeId, file, recordId) {
    return withLock(async () => {
      applyConfig(await loadConfig(storeId));
      const result = await new Promise<{
        public_id: string;
        resource_type: string;
      }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `stores/${storeId}/bills`,
            public_id: `rec-${recordId}`,
            resource_type: "image",
            // authenticated assets: direct URLs do not work without signature
            type: "authenticated",
            context: { store_id: storeId, record_id: recordId },
          },
          (err: Error | undefined, res: { public_id: string; resource_type: string } | undefined) =>
            err || !res ? reject(err ?? new Error("upload failed")) : resolve(res),
        );
        stream.end(file.buffer);
      });
      return {
        assetId: result.public_id,
        publicId: result.public_id,
        resourceType: result.resource_type,
      };
    });
  },

  getAuthorizedDelivery(storeId, publicId) {
    return withLock(async () => {
      const cfg = await loadConfig(storeId);
      return cloudinary.url(publicId, {
        ...cfg,
        resource_type: "image",
        type: "authenticated",
        sign_url: true,
        secure: true,
        expire_at: Math.floor(Date.now() / 1000) + 300, // 5-minute delivery URL
      });
    });
  },

  deleteBill(storeId, publicId) {
    return withLock(async () => {
      applyConfig(await loadConfig(storeId));
      await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        type: "authenticated",
      });
    });
  },

  testConnection(storeId) {
    return withLock(async () => {
      try {
        applyConfig(await loadConfig(storeId, false));
        await cloudinary.api.ping();
        return true;
      } catch {
        return false;
      }
    });
  },

  getUsage(storeId) {
    return withLock(async () => {
      try {
        applyConfig(await loadConfig(storeId, false));
        const res = (await cloudinary.api.usage()) as {
          plan?: string;
          storage?: { used?: number; limit?: number };
          bandwidth?: { used?: number; limit?: number };
          requests?: { used?: number; limit?: number };
          derived_requests?: { used?: number; limit?: number };
        };
        const pick = (o?: { used?: number; limit?: number }) =>
          o && typeof o.used === "number"
            ? { used: o.used, limit: typeof o.limit === "number" ? o.limit : 0 }
            : null;
        return {
          storage: pick(res.storage),
          bandwidth: pick(res.bandwidth),
          requests: pick(res.requests),
          derivedRequests: pick(res.derived_requests),
          plan: res.plan ?? "unknown",
        };
      } catch {
        return null;
      }
    });
  },
};

export async function assertStoreUsable(storeId: string) {
  const rows = await db
    .select({ status: medicalStores.status })
    .from(medicalStores)
    .where(eq(medicalStores.id, storeId))
    .limit(1);
  if (!rows[0] || rows[0].status !== "active") {
    throw new HttpError(403, "Store is not active");
  }
}
