import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

const sql = neon(process.env.DATABASE_URL);

async function migrate() {
  console.log("🚀 Creating worker subsystem tables in Neon PostgreSQL...");

  // 1. worker_services
  await sql`
    CREATE TABLE IF NOT EXISTS worker_services (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      worker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service_id UUID REFERENCES services(id) ON DELETE SET NULL,
      title VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL,
      description TEXT NOT NULL,
      hourly_rate INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 60,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  console.log("  ✓ worker_services table ready");

  // 2. worker_availability
  await sql`
    CREATE TABLE IF NOT EXISTS worker_availability (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      worker_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      is_available_manual BOOLEAN NOT NULL DEFAULT true,
      auto_shift_enabled BOOLEAN NOT NULL DEFAULT true,
      shift_start VARCHAR(10) NOT NULL DEFAULT '10:00',
      shift_end VARCHAR(10) NOT NULL DEFAULT '22:00',
      working_days JSONB NOT NULL DEFAULT '["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  console.log("  ✓ worker_availability table ready");

  // 3. worker_documents
  await sql`
    CREATE TABLE IF NOT EXISTS worker_documents (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      worker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      document_type VARCHAR(50) NOT NULL,
      document_number VARCHAR(100) NOT NULL,
      "fileName" VARCHAR(255) NOT NULL,
      file_url TEXT NOT NULL,
      verification_status VARCHAR(50) NOT NULL DEFAULT 'pending',
      rejection_reason TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  console.log("  ✓ worker_documents table ready");

  // 4. worker_verifications
  await sql`
    CREATE TABLE IF NOT EXISTS worker_verifications (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      worker_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(50) NOT NULL DEFAULT 'pending',
      notes TEXT,
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reviewed_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  console.log("  ✓ worker_verifications table ready");

  // 5. worker_withdrawals
  await sql`
    CREATE TABLE IF NOT EXISTS worker_withdrawals (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      worker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL,
      payout_method VARCHAR(50) NOT NULL,
      payout_details JSONB NOT NULL,
      status VARCHAR(50) NOT NULL DEFAULT 'pending',
      reference_id VARCHAR(100),
      rejection_reason TEXT,
      requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      processed_at TIMESTAMPTZ
    );
  `;
  console.log("  ✓ worker_withdrawals table ready");

  // 6. worker_settings
  await sql`
    CREATE TABLE IF NOT EXISTS worker_settings (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      worker_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      email_notifications BOOLEAN NOT NULL DEFAULT true,
      push_notifications BOOLEAN NOT NULL DEFAULT true,
      sms_notifications BOOLEAN NOT NULL DEFAULT true,
      auto_accept_jobs BOOLEAN NOT NULL DEFAULT false,
      instant_booking BOOLEAN NOT NULL DEFAULT true,
      preferred_language VARCHAR(20) NOT NULL DEFAULT 'en',
      max_radius_km INTEGER NOT NULL DEFAULT 15,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  console.log("  ✓ worker_settings table ready");

  console.log("🎉 All 6 worker subsystem tables created/verified successfully in Neon DB!");
}

migrate().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
