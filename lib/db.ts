import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Neon HTTP driver: murni `fetch`, tanpa TCP socket, jadi jalan di Cloudflare
 * Workers maupun Node tanpa build native.
 */
type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as { __ntpDb?: Db };

export function getDb(): Db {
  if (globalForDb.__ntpDb) return globalForDb.__ntpDb;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL belum diset");
  }
  const db = drizzle(neon(url), { schema });
  globalForDb.__ntpDb = db;
  return db;
}

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
