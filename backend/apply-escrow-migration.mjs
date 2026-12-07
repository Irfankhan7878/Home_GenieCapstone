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

async function applyEscrowMigration() {
  console.log("🚀 Applying Escrow & Dual-Completion Verification Migration to Neon Database...");

  try {
    // 1. Add escrow & dual-completion columns to bookings
    await sql`
      ALTER TABLE bookings
      ADD COLUMN IF NOT EXISTS worker_completed BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS user_completed BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS worker_completed_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS user_completed_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS escrow_status VARCHAR(50) NOT NULL DEFAULT 'none',
      ADD COLUMN IF NOT EXISTS escrow_amount INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS escrow_released_at TIMESTAMPTZ;
    `;
    console.log("  ✓ Escrow and dual-completion columns added to bookings table");

    // 2. Add escrow columns to payments
    await sql`
      ALTER TABLE payments
      ADD COLUMN IF NOT EXISTS escrow_status VARCHAR(50) NOT NULL DEFAULT 'none',
      ADD COLUMN IF NOT EXISTS released_to_company_id UUID REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ;
    `;
    console.log("  ✓ Escrow columns added to payments table");

    console.log("🎉 Escrow migration completed successfully!");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyEscrowMigration();
