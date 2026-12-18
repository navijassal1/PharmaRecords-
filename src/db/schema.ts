import {
  char,
  datetime,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

const id = () => char("id", { length: 36 }).primaryKey();
const createdAt = () =>
  datetime("created_at", { mode: "date", fsp: 3 }).notNull();
const updatedAt = () =>
  datetime("updated_at", { mode: "date", fsp: 3 }).notNull();

export const STORE_STATUSES = [
  "pending",
  "active",
  "suspended",
  "closed",
] as const;
export const USER_STATUSES = ["invited", "active", "disabled"] as const;
export const MEMBERSHIP_ROLES = ["store_admin", "chemist"] as const;
export const MEMBERSHIP_STATUSES = ["invited", "active", "disabled"] as const;
export const STORAGE_CONFIG_STATUSES = [
  "pending",
  "active",
  "disabled",
] as const;

export const medicalStores = mysqlTable("medical_stores", {
  id: id(),
  name: varchar("name", { length: 150 }).notNull(),
  slug: varchar("slug", { length: 150 }).notNull(),
  status: mysqlEnum("status", STORE_STATUSES).notNull().default("pending"),
  // Max non-disabled members (admins + chemists). NULL = unlimited.
  memberLimit: int("member_limit"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const users = mysqlTable(
  "users",
  {
    id: id(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    status: mysqlEnum("status", USER_STATUSES).notNull().default("invited"),
    isPlatformAdmin: varchar("is_platform_admin", { length: 1 })
      .notNull()
      .default("0"),
    mfaSecretEnc: text("mfa_secret_enc"),
    mfaEnabled: varchar("mfa_enabled", { length: 1 }).notNull().default("0"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const storeMembers = mysqlTable(
  "store_members",
  {
    id: id(),
    storeId: char("store_id", { length: 36 })
      .notNull()
      .references(() => medicalStores.id),
    userId: char("user_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    role: mysqlEnum("role", MEMBERSHIP_ROLES).notNull(),
    status: mysqlEnum("status", MEMBERSHIP_STATUSES).notNull().default(
      "invited",
    ),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("store_members_store_user_idx").on(t.storeId, t.userId),
    index("store_members_user_idx").on(t.userId),
  ],
);

export const customerRecords = mysqlTable(
  "customer_records",
  {
    id: id(),
    storeId: char("store_id", { length: 36 })
      .notNull()
      .references(() => medicalStores.id),
    customerName: varchar("customer_name", { length: 150 }).notNull(),
    mobileNumber: varchar("mobile_number", { length: 20 }).notNull(),
    customerReferenceCiphertext: text("customer_reference_ciphertext"),
    customerReferenceLookupHash: varchar("customer_reference_lookup_hash", {
      length: 64,
    }),
    billCloudinaryId: varchar("bill_cloudinary_id", { length: 255 }).notNull(),
    description: text("description"),
    createdBy: char("created_by", { length: 36 }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: datetime("deleted_at", { mode: "date", fsp: 3 }),
    deletedBy: char("deleted_by", { length: 36 }),
  },
  (t) => [
    index("idx_store_date").on(t.storeId, t.createdAt, t.id),
    index("idx_store_creator_date").on(t.storeId, t.createdBy, t.createdAt),
    index("idx_store_mobile").on(t.storeId, t.mobileNumber),
    index("idx_store_name").on(t.storeId, t.customerName),
    index("idx_store_ref_hash").on(
      t.storeId,
      t.customerReferenceLookupHash,
    ),
  ],
);

export const cloudinaryConfigs = mysqlTable(
  "cloudinary_configs",
  {
    id: id(),
    storeId: char("store_id", { length: 36 })
      .notNull()
      .references(() => medicalStores.id),
    cloudName: varchar("cloud_name", { length: 255 }).notNull(),
    apiKey: varchar("api_key", { length: 255 }).notNull(),
    encryptedSecret: text("encrypted_secret").notNull(),
    keyVersion: varchar("key_version", { length: 20 }).notNull().default("v1"),
    status: mysqlEnum("status", STORAGE_CONFIG_STATUSES)
      .notNull()
      .default("pending"),
    verifiedAt: datetime("verified_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("cloudinary_configs_store_idx").on(t.storeId)],
);

export const sessions = mysqlTable(
  "sessions",
  {
    id: id(),
    userId: char("user_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    activeStoreId: char("active_store_id", { length: 36 }),
    expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
    createdAt: createdAt(),
    lastSeenAt: datetime("last_seen_at", { mode: "date", fsp: 3 }).notNull(),
    revokedAt: datetime("revoked_at", { mode: "date", fsp: 3 }),
    userAgent: varchar("user_agent", { length: 500 }),
    ip: varchar("ip", { length: 45 }),
  },
  (t) => [
    uniqueIndex("sessions_token_hash_idx").on(t.tokenHash),
    index("sessions_user_idx").on(t.userId),
  ],
);

export const passwordResetTokens = mysqlTable(
  "password_reset_tokens",
  {
    id: id(),
    userId: char("user_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    tokenHash: char("token_hash", { length: 64 }).notNull(),
    expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
    usedAt: datetime("used_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
  },
  (t) => [index("prt_token_idx").on(t.tokenHash)],
);

export const auditLogs = mysqlTable(
  "audit_logs",
  {
    id: id(),
    storeId: char("store_id", { length: 36 }),
    actorId: char("actor_id", { length: 36 }),
    action: varchar("action", { length: 100 }).notNull(),
    entityType: varchar("entity_type", { length: 100 }),
    entityId: varchar("entity_id", { length: 64 }),
    changes: json("changes"),
    ip: varchar("ip", { length: 45 }),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_store_date").on(t.storeId, t.createdAt),
    index("audit_actor").on(t.actorId),
  ],
);

export const mfaChallenges = mysqlTable(
  "mfa_challenges",
  {
    id: id(),
    userId: char("user_id", { length: 36 })
      .notNull()
      .references(() => users.id),
    challengeTokenHash: char("challenge_token_hash", { length: 64 }).notNull(),
    expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
    consumedAt: datetime("consumed_at", { mode: "date", fsp: 3 }),
    createdAt: createdAt(),
  },
  (t) => [index("mfa_challenge_idx").on(t.challengeTokenHash)],
);
