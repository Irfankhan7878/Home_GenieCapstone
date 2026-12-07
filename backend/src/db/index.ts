import { neon } from "@neondatabase/serverless";
import { drizzle, NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

const dbCache = new Map<string, Database>();

export function getDb(databaseUrl: string): Database {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing. Please configure it in .dev.vars or Cloudflare secrets.");
  }
  let db = dbCache.get(databaseUrl);
  if (!db) {
    const sql = neon(databaseUrl);
    db = drizzle(sql, { schema });
    dbCache.set(databaseUrl, db);
  }
  return db;
}

export * from "./schema";
