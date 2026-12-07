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

async function hashPasswordNode(password) {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    passwordKey,
    256
  );

  const saltHex = Array.from(salt).map((b) => b.toString(16).padStart(2, "0")).join("");
  const hashHex = Array.from(new Uint8Array(derivedBits)).map((b) => b.toString(16).padStart(2, "0")).join("");

  return `pbkdf2$100000$${saltHex}$${hashHex}`;
}

async function applyAdminMigration() {
  console.log("🚀 Applying Admin Panel Subsystem migration to Neon Database...");

  try {
    // 1. Create system_settings table
    await sql`
      CREATE TABLE IF NOT EXISTS system_settings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        key VARCHAR(100) NOT NULL UNIQUE,
        value BOOLEAN NOT NULL DEFAULT true,
        label VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100) NOT NULL DEFAULT 'enforcement',
        updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ system_settings table ready");

    // 2. Create audit_logs table
    await sql`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        admin_name VARCHAR(255) NOT NULL DEFAULT 'System Admin',
        action VARCHAR(100) NOT NULL,
        target_type VARCHAR(100) NOT NULL,
        target_id VARCHAR(255),
        target_name VARCHAR(255),
        old_value JSONB,
        new_value JSONB,
        reason TEXT DEFAULT '',
        ip_address VARCHAR(50) DEFAULT '127.0.0.1',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ audit_logs table ready");

    // 3. Create bulk_import_batches table
    await sql`
      CREATE TABLE IF NOT EXISTS bulk_import_batches (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        batch_number VARCHAR(100) NOT NULL UNIQUE,
        role VARCHAR(50) NOT NULL,
        record_count INTEGER NOT NULL DEFAULT 0,
        onboarding_bypassed BOOLEAN NOT NULL DEFAULT true,
        verification_bypassed BOOLEAN NOT NULL DEFAULT true,
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        imported_user_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ bulk_import_batches table ready");

    // 4. Seed Default Admin Account if missing
    const adminEmail = process.env.ADMIN_SEED_EMAIL || "admin@karmika.org";
    const adminUsername = process.env.ADMIN_SEED_USERNAME || "admin";
    const adminPasswordPlain = process.env.ADMIN_SEED_PASSWORD;
    if (!adminPasswordPlain) {
      throw new Error("ADMIN_SEED_PASSWORD environment variable is required to seed the admin account.");
    }

    const existingAdmin = await sql`
      SELECT id, email, username FROM users WHERE email = ${adminEmail} OR username = ${adminUsername} LIMIT 1;
    `;

    const adminHash = await hashPasswordNode(adminPasswordPlain);
    if (existingAdmin.length === 0) {
      await sql`
        INSERT INTO users (
          name, username, email, phone_number, password_hash, role, onboarding_completed, created_at, updated_at
        ) VALUES (
          'System Administrator',
          ${adminUsername},
          ${adminEmail},
          '+91 172 200 0001',
          ${adminHash},
          'admin',
          true,
          NOW(),
          NOW()
        );
      `;
      console.log("  ✓ Created Admin Account:");
      console.log(`      Email:    ${adminEmail}`);
      console.log(`      Username: ${adminUsername}`);
      console.log(`      Role:     admin`);
    } else {
      await sql`
        UPDATE users 
        SET role = 'admin', password_hash = ${adminHash}, onboarding_completed = true, updated_at = NOW()
        WHERE id = ${existingAdmin[0].id};
      `;
      console.log("  ✓ Admin account verified, password updated from ADMIN_SEED_PASSWORD, and role set to 'admin'");
    }

    // 5. Seed default System Control Settings if missing
    await sql`
      INSERT INTO system_settings (key, value, label, description, category)
      VALUES 
        ('onboarding_enforcement', true, 'Onboarding Enforcement Gate', 'When ON, User/Company/Worker must complete onboarding before dashboard access.', 'enforcement'),
        ('police_verification_required', true, 'Police Verification Requirement', 'When ON, workers and companies undergo real background document verification.', 'enforcement'),
        ('test_bulk_mode', false, 'Testing / Bulk Data Mode', 'Allows bulk test imports and automatic bypass tagging.', 'testing')
      ON CONFLICT (key) DO NOTHING;
    `;
    console.log("  ✓ Baseline system control settings ready");

    console.log("🎉 Admin Panel Migration completed successfully!");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyAdminMigration();
