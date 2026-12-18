import { z } from "zod";

export const emailSchema = z.string().trim().email().max(255);
export const passwordSchema = z.string().min(10).max(200);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});

export const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be lowercase kebab-case")
    .max(150),
  adminEmail: emailSchema,
  adminName: z.string().trim().min(1).max(150).optional(),
  memberLimit: z.coerce.number().int().min(1).max(10000).optional(),
});

export const updateStoreStatusSchema = z.object({
  status: z.enum(["pending", "active", "suspended", "closed"]),
});

export const createStoreUserSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(1).max(150).optional(),
  role: z.enum(["store_admin", "chemist"]),
});

export const updateStoreUserSchema = z.object({
  status: z.enum(["active", "disabled"]).optional(),
  role: z.enum(["store_admin", "chemist"]).optional(),
});

const aadhaarSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^\d{12}$/, "Aadhaar number must be 12 digits"));

export const recordCreateSchema = z.object({
  customerName: z.string().trim().min(1).max(150),
  mobileNumber: z.string().trim().min(6).max(20).regex(/^[+\d][\d\s-]*$/, "invalid mobile number"),
  aadhaarNumber: aadhaarSchema,
  description: z.string().trim().max(2000).optional(),
});

export const recordUpdateSchema = z.object({
  customerName: z.string().trim().min(1).max(150).optional(),
  mobileNumber: z
    .string()
    .trim()
    .min(6)
    .max(20)
    .regex(/^[+\d][\d\s-]*$/, "invalid mobile number")
    .optional(),
  aadhaarNumber: aadhaarSchema.optional(),
  description: z.string().trim().max(2000).nullable().optional(),
});

export const recordListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  sort: z.enum(["newest", "oldest", "name"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().refine((n) => [10, 25, 50].includes(n)).default(10),
});

export const storageConfigSchema = z.object({
  cloudName: z.string().trim().min(1).max(255),
  apiKey: z.string().trim().min(1).max(255),
  apiSecret: z.string().trim().min(1).max(255),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: passwordSchema,
});

export const setupPasswordSchema = z.object({
  token: z.string().min(20),
  password: passwordSchema,
});

export const mfaVerifySchema = z.object({
  challengeToken: z.string().min(20),
  code: z.string().regex(/^\d{6}$/),
});

export const mfaSetupSchema = z.object({
  challengeToken: z.string().min(20).optional(),
  code: z.string().regex(/^\d{6}$/),
});

export const contextSwitchSchema = z.object({
  storeId: z.string().uuid(),
});

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpErrorLike(400, "Invalid request", result.error.flatten());
  }
  return result.data;
}

export class HttpErrorLike extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}
