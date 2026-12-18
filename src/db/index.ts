import { createPool } from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url && process.env.NODE_ENV === "production") {
  throw new Error("DATABASE_URL is required");
}

const pool = createPool(
  url ?? "mysql://root:root@127.0.0.1:3306/medical_chemist_portal",
);

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };
