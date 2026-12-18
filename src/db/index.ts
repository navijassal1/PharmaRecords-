
import { createPool } from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";

const connectionUrl =
  process.env.DATABASE_URL ??
  "mysql://root:root@127.0.0.1:3306/medical_chemist_portal";

const parsedUrl = new URL(connectionUrl);
const sslCaBase64 = process.env.DATABASE_SSL_CA;
const sslCa = sslCaBase64
  ? Buffer.from(sslCaBase64, "base64").toString("utf8")
  : undefined;

if (process.env.NODE_ENV === "production" && !sslCa) {
  throw new Error("DATABASE_SSL_CA is required in production");
}

const pool = createPool({
  host: parsedUrl.hostname,
  port: Number(parsedUrl.port || 3306),
  user: decodeURIComponent(parsedUrl.username),
  password: decodeURIComponent(parsedUrl.password),
  database: decodeURIComponent(parsedUrl.pathname.slice(1)),
  ssl: sslCa
    ? {
        ca: sslCa,
        rejectUnauthorized: true,
      }
    : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };
