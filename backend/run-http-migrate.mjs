import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

async function runMigrate() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is not set!");
    process.exit(1);
  }

  console.log("🚀 Applying migrations via Neon HTTP connection...");
  const sql = neon(databaseUrl);
  const db = drizzle(sql);

  try {
    await migrate(db, { migrationsFolder: "./drizzle" });
    console.log("✅ Migrations applied successfully!");
  } catch (err) {
    console.error("❌ Migration error:", err);
    process.exit(1);
  }
}

runMigrate();
