import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is missing!");
  process.exit(1);
}

const sql = neon(databaseUrl);

async function applyMigration() {
  console.log("Applying company tables and columns migration to Neon database...");

  try {
    // 1. Create company_workers table
    await sql`
      CREATE TABLE IF NOT EXISTS company_workers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        company_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        worker_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status varchar(50) DEFAULT 'active' NOT NULL,
        enrolled_at timestamp with time zone DEFAULT now() NOT NULL,
        CONSTRAINT company_worker_unique UNIQUE(company_user_id, worker_user_id)
      );
    `;
    console.log("  ✓ Created/verified company_workers table");

    // 2. Create company_activity_log table
    await sql`
      CREATE TABLE IF NOT EXISTS company_activity_log (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        company_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type varchar(50) NOT NULL,
        message text NOT NULL,
        metadata jsonb,
        created_at timestamp with time zone DEFAULT now() NOT NULL
      );
    `;
    console.log("  ✓ Created/verified company_activity_log table");

    // 3. Create company_settings table
    await sql`
      CREATE TABLE IF NOT EXISTS company_settings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        company_user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        auto_assign_enabled boolean DEFAULT true NOT NULL,
        email_notifications boolean DEFAULT true NOT NULL,
        push_notifications boolean DEFAULT true NOT NULL,
        sms_notifications boolean DEFAULT false NOT NULL,
        preferred_language varchar(20) DEFAULT 'en' NOT NULL,
        service_radius_km integer DEFAULT 25 NOT NULL,
        updated_at timestamp with time zone DEFAULT now() NOT NULL
      );
    `;
    console.log("  ✓ Created/verified company_settings table");

    // 4. Add columns to bookings table
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES users(id) ON DELETE SET NULL;`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS request_number varchar(30);`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS urgency varchar(20) DEFAULT 'normal' NOT NULL;`;
    await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS address_label varchar(255);`;
    console.log("  ✓ Added company_id, request_number, urgency, and address_label columns to bookings");

    console.log("🎉 Migration applied successfully!");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyMigration();
