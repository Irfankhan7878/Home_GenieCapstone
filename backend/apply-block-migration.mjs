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

async function applyBlockMigration() {
  console.log("🚀 Applying User Account Blocking Migration to Neon Database...");

  try {
    // 1. Add block columns to users table
    await sql`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS account_status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
      ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS blocked_until TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS block_reason TEXT DEFAULT '',
      ADD COLUMN IF NOT EXISTS blocked_by VARCHAR(255);
    `;
    console.log("  ✓ Block columns added to users table");

    // 2. Create user_block_history table
    await sql`
      CREATE TABLE IF NOT EXISTS user_block_history (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        action VARCHAR(50) NOT NULL,
        block_type VARCHAR(50),
        reason TEXT DEFAULT '',
        blocked_at TIMESTAMPTZ,
        blocked_until TIMESTAMPTZ,
        blocked_by VARCHAR(255),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ user_block_history table ready");

    console.log("🎉 Block Migration completed successfully!");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyBlockMigration();
