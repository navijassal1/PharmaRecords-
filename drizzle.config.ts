
import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const parsedUrl = new URL(databaseUrl);

const isTiDB = parsedUrl.hostname.includes(
  "tidbcloud.com"
);

const sslCaBase64 = process.env.DATABASE_SSL_CA;

if (isTiDB && !sslCaBase64) {
  throw new Error("DATABASE_SSL_CA is required for TiDB");
}

const sslCa = sslCaBase64
  ? Buffer.from(sslCaBase64, "base64").toString("utf8")
  : undefined;

export default defineConfig({
  dialect: "mysql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",

  dbCredentials: {
    host: parsedUrl.hostname,
    port: Number(parsedUrl.port || 3306),
    user: decodeURIComponent(parsedUrl.username),
    password: decodeURIComponent(parsedUrl.password),
    database: decodeURIComponent(parsedUrl.pathname.slice(1)),

    ...(isTiDB
      ? {
          ssl: {
            ca: sslCa,
            rejectUnauthorized: true,
          },
        }
      : {}),
  },
});
