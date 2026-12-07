import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: "backend/.dev.vars" });
dotenv.config({ path: ".env" });
dotenv.config({ path: "backend/.env" });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is missing!");
  process.exit(1);
}

const sql = neon(databaseUrl);

async function applyMigration() {
  console.log("🚀 Applying Fair Dispatch & Opportunity Distribution Migration...");
  try {
    await sql`
      ALTER TABLE bookings
      ADD COLUMN IF NOT EXISTS declined_worker_ids JSONB DEFAULT '[]'::jsonb;
    `;
    console.log("  ✓ Added declined_worker_ids JSONB to bookings");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyMigration();
