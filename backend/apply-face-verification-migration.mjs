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

async function applyFaceVerificationMigration() {
  console.log("🚀 Applying Face Verification & Arrival Presence Migration to Neon Database...");

  try {
    // 1. Add face embedding columns to worker_profiles
    await sql`
      ALTER TABLE worker_profiles
      ADD COLUMN IF NOT EXISTS face_embedding JSONB,
      ADD COLUMN IF NOT EXISTS face_photo_url TEXT,
      ADD COLUMN IF NOT EXISTS face_registered_at TIMESTAMPTZ;
    `;
    console.log("  ✓ Face embedding columns added to worker_profiles");

    // 2. Add arrival face verification columns to bookings
    await sql`
      ALTER TABLE bookings
      ADD COLUMN IF NOT EXISTS worker_arrived BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS worker_arrived_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS arrival_photo_url TEXT,
      ADD COLUMN IF NOT EXISTS arrival_face_match_score INTEGER,
      ADD COLUMN IF NOT EXISTS arrival_verified_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS arrival_notes TEXT;
    `;
    console.log("  ✓ Arrival face verification columns added to bookings");

    // 3. Create worker_face_verifications audit log table
    await sql`
      CREATE TABLE IF NOT EXISTS worker_face_verifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        worker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
        verification_type VARCHAR(50) NOT NULL,
        similarity_score INTEGER,
        is_verified BOOLEAN NOT NULL DEFAULT false,
        arrival_photo_url TEXT,
        registered_photo_url TEXT,
        latitude VARCHAR(50),
        longitude VARCHAR(50),
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ worker_face_verifications table created successfully");

    console.log("🎉 Face verification migration completed successfully!");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyFaceVerificationMigration();
