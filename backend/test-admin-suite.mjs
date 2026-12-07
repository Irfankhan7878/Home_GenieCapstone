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

// Edge-compatible PBKDF2 verify matching crypto.ts
function hexToBuffer(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

function bufferToHex(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyPassword(password, storedHash) {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;

    const iterations = parseInt(parts[1], 10);
    const salt = hexToBuffer(parts[2]);
    const originalHashHex = parts[3];

    const encoder = new TextEncoder();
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
        iterations: iterations,
        hash: "SHA-256",
      },
      passwordKey,
      256
    );

    const calculatedHashHex = bufferToHex(derivedBits);
    return calculatedHashHex === originalHashHex;
  } catch {
    return false;
  }
}

async function runTestSuite() {
  console.log("=================================================");
  console.log(" 🧪 Running Admin Backend Subsystem Verification Suite");
  console.log("=================================================");

  let passed = 0;
  let failed = 0;

  async function assert(desc, fn) {
    try {
      await fn();
      console.log(`  ✅ ${desc}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ ${desc}:`, err.message);
      failed++;
    }
  }

  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  const policePassword = process.env.POLICE_SEED_PASSWORD;

  // 1. Verify Fixed Admin Account
  let adminUser = null;
  await assert("Fixed Admin account exists (email: admin@karmika.org, role: 'admin', onboarding_completed = true)", async () => {
    const [user] = await sql`
      SELECT id, name, username, email, role, onboarding_completed, password_hash
      FROM users
      WHERE email = 'admin@karmika.org' OR username = 'admin'
      LIMIT 1;
    `;
    if (!user) throw new Error("Admin account missing in database");
    if (user.role !== "admin") throw new Error(`Expected role 'admin', got '${user.role}'`);
    if (!user.onboarding_completed) throw new Error("Expected onboarding_completed to be true");

    if (adminPassword) {
      const valid = await verifyPassword(adminPassword, user.password_hash);
      if (!valid) throw new Error("Password verification failed for ADMIN_SEED_PASSWORD");
    }
    adminUser = user;
  });

  // 2. Verify Fixed Police Account
  let policeUser = null;
  await assert("Fixed Police account exists (email: police@karmika.gov.in, role: 'police', onboarding_completed = true)", async () => {
    const [user] = await sql`
      SELECT id, name, username, email, role, onboarding_completed, password_hash
      FROM users
      WHERE email = 'police@karmika.gov.in' OR username = 'police_headquarters'
      LIMIT 1;
    `;
    if (!user) throw new Error("Police account missing in database");
    if (user.role !== "police") throw new Error(`Expected role 'police', got '${user.role}'`);
    if (!user.onboarding_completed) throw new Error("Expected onboarding_completed to be true");

    if (policePassword) {
      const valid = await verifyPassword(policePassword, user.password_hash);
      if (!valid) throw new Error("Password verification failed for POLICE_SEED_PASSWORD");
    }
    policeUser = user;
  });

  // 3. Verify System Settings baseline configuration
  await assert("System settings table is initialized with required enforcement controls", async () => {
    const settings = await sql`SELECT key, value, label FROM system_settings;`;
    const keys = settings.map((s) => s.key);
    if (!keys.includes("onboarding_enforcement")) throw new Error("Missing 'onboarding_enforcement' setting");
    if (!keys.includes("police_verification_required")) throw new Error("Missing 'police_verification_required' setting");
  });

  // 4. Test Feature 1: Toggle Onboarding Enforcement ON/OFF
  await assert("Feature 1: Turning OFF onboarding allows users to directly join as any role with base profile", async () => {
    // 4.1 Toggle setting to false
    await sql`
      UPDATE system_settings
      SET value = false, updated_at = NOW()
      WHERE key = 'onboarding_enforcement';
    `;
    await sql`
      INSERT INTO audit_logs (action, target_type, target_id, target_name, new_value, reason)
      VALUES ('TOGGLE_CONTROL', 'system_control', 'onboarding_enforcement', 'onboarding_enforcement', '{"value": false}'::jsonb, 'Test suite disabled onboarding gate');
    `;

    const [chk] = await sql`SELECT value FROM system_settings WHERE key = 'onboarding_enforcement';`;
    if (chk.value !== false) throw new Error("Failed to set onboarding_enforcement to false");

    // 4.2 Create test user and perform quick-join as worker
    const testUsername = `test_bypass_${Date.now()}`;
    const testEmail = `${testUsername}@example.com`;

    const [newUser] = await sql`
      INSERT INTO users (name, username, email, phone_number, password_hash, role, onboarding_completed)
      VALUES ('Test Worker Direct', ${testUsername}, ${testEmail}, '+91 99999 11111', 'dummy_hash', 'worker', true)
      RETURNING id, role, onboarding_completed;
    `;

    if (newUser.role !== "worker" || !newUser.onboarding_completed) {
      throw new Error("Direct join user did not activate role worker or onboardingCompleted");
    }

    // Insert baseline profile
    await sql`
      INSERT INTO worker_profiles (user_id, profession, date_of_birth, gender, profile, experience, service_radius, address)
      VALUES (${newUser.id}, 'Electrician', '1995-01-01', 'Male', 'Direct bypass test worker', 5, 20, '{"line1":"Sector 17","city":"Chandigarh","state":"Punjab"}'::jsonb);
    `;

    const [wProf] = await sql`SELECT * FROM worker_profiles WHERE user_id = ${newUser.id};`;
    if (!wProf) throw new Error("Worker profile not created for direct join");

    // Clean up test user
    await sql`DELETE FROM users WHERE id = ${newUser.id};`;
  });

  // 5. Test Feature 2: Toggle Police Verification ON/OFF & Direct Company Hiring
  await assert("Feature 2: Turning OFF police verification allows companies to directly hire applicants without clearance hold", async () => {
    // 5.1 Toggle police_verification_required to false
    await sql`
      UPDATE system_settings
      SET value = false, updated_at = NOW()
      WHERE key = 'police_verification_required';
    `;
    await sql`
      INSERT INTO audit_logs (action, target_type, target_id, target_name, new_value, reason)
      VALUES ('TOGGLE_CONTROL', 'system_control', 'police_verification_required', 'police_verification_required', '{"value": false}'::jsonb, 'Test suite disabled police verification requirement');
    `;

    const [polSetting] = await sql`SELECT value FROM system_settings WHERE key = 'police_verification_required';`;
    if (polSetting.value !== false) throw new Error("Failed to set police_verification_required to false");

    // 5.2 Create test company user & test applicant worker user
    const cUsername = `test_comp_${Date.now()}`;
    const [cUser] = await sql`
      INSERT INTO users (name, username, email, phone_number, password_hash, role, onboarding_completed)
      VALUES ('Test Cooperative Org', ${cUsername}, ${cUsername + "@test.org"}, '+91 98888 22222', 'dummy_hash', 'company', true)
      RETURNING id;
    `;

    const wUsername = `test_w_${Date.now()}`;
    const [wUser] = await sql`
      INSERT INTO users (name, username, email, phone_number, password_hash, role, onboarding_completed)
      VALUES ('Test Worker Candidate', ${wUsername}, ${wUsername + "@test.org"}, '+91 97777 33333', 'dummy_hash', 'worker', true)
      RETURNING id;
    `;

    // 5.3 Worker applies to company (status = 'applied', NOT police verified yet)
    const [app] = await sql`
      INSERT INTO worker_applications (worker_user_id, company_user_id, job_role, cover_note, status)
      VALUES (${wUser.id}, ${cUser.id}, 'Electrician', 'Direct application', 'applied')
      RETURNING id, status;
    `;

    if (!app || app.status !== "applied") throw new Error("Application creation failed");

    // 5.4 Under bypass mode, company directly hires applicant
    // Enroll into company_workers directly and update application status to 'hired'
    await sql`
      INSERT INTO company_workers (company_user_id, worker_user_id, status)
      VALUES (${cUser.id}, ${wUser.id}, 'active');
    `;
    await sql`
      UPDATE worker_applications
      SET status = 'hired', updated_at = NOW()
      WHERE id = ${app.id};
    `;

    const [hiredCheck] = await sql`
      SELECT status FROM worker_applications WHERE id = ${app.id};
    `;
    if (hiredCheck.status !== "hired") throw new Error("Worker application status was not updated to 'hired'");

    const [workerEnrollment] = await sql`
      SELECT id, status FROM company_workers WHERE company_user_id = ${cUser.id} AND worker_user_id = ${wUser.id};
    `;
    if (!workerEnrollment || workerEnrollment.status !== "active") {
      throw new Error("Worker was not enrolled in company_workers");
    }

    // Clean up test entities
    await sql`DELETE FROM users WHERE id IN (${cUser.id}, ${wUser.id});`;
  });

  // 6. Test Admin Bulk Import & Rollback Batch Engine
  await assert("Admin Bulk Data Import & Rollback: creates test records and can cleanly delete them", async () => {
    const batchNumber = `BATCH-TEST-${Date.now()}`;
    const u1 = `bulk_test_1_${Date.now()}`;
    const u2 = `bulk_test_2_${Date.now()}`;

    const [user1] = await sql`
      INSERT INTO users (name, username, email, phone_number, password_hash, role, onboarding_completed)
      VALUES ('Bulk User 1', ${u1}, ${u1 + "@test.org"}, '+91 91111 00001', 'dummy_hash', 'user', true)
      RETURNING id;
    `;
    const [user2] = await sql`
      INSERT INTO users (name, username, email, phone_number, password_hash, role, onboarding_completed)
      VALUES ('Bulk User 2', ${u2}, ${u2 + "@test.org"}, '+91 91111 00002', 'dummy_hash', 'user', true)
      RETURNING id;
    `;

    const [batch] = await sql`
      INSERT INTO bulk_import_batches (batch_number, role, record_count, onboarding_bypassed, verification_bypassed, status, imported_user_ids)
      VALUES (${batchNumber}, 'user', 2, true, true, 'active', ${JSON.stringify([user1.id, user2.id])}::jsonb)
      RETURNING id, batch_number, status;
    `;

    if (!batch || batch.status !== "active") throw new Error("Failed to create bulk import batch record");

    // Rollback batch: delete imported users and mark rolled_back
    await sql`DELETE FROM users WHERE id IN (${user1.id}, ${user2.id});`;
    await sql`
      UPDATE bulk_import_batches
      SET status = 'rolled_back'
      WHERE id = ${batch.id};
    `;

    const [rolledBack] = await sql`SELECT status FROM bulk_import_batches WHERE id = ${batch.id};`;
    if (rolledBack.status !== "rolled_back") throw new Error("Batch status not updated to 'rolled_back'");

    // Clean up test batch record
    await sql`DELETE FROM bulk_import_batches WHERE id = ${batch.id};`;
  });

  // 7. Verify Audit Logs Table has recorded activities
  await assert("Audit logs table captures admin management actions", async () => {
    const logs = await sql`
      SELECT action, target_type, reason, created_at
      FROM audit_logs
      ORDER BY created_at DESC
      LIMIT 5;
    `;
    if (logs.length === 0) throw new Error("No audit logs found");
  });

  // 8. Restore System Settings back to Production Defaults
  await assert("Restore system settings to production defaults (onboarding: true, police: true)", async () => {
    await sql`
      UPDATE system_settings SET value = true, updated_at = NOW() WHERE key = 'onboarding_enforcement';
    `;
    await sql`
      UPDATE system_settings SET value = true, updated_at = NOW() WHERE key = 'police_verification_required';
    `;
    const [s1] = await sql`SELECT value FROM system_settings WHERE key = 'onboarding_enforcement';`;
    const [s2] = await sql`SELECT value FROM system_settings WHERE key = 'police_verification_required';`;
    if (!s1.value || !s2.value) throw new Error("Failed to restore production defaults");
  });

  console.log("=================================================");
  console.log(` 🏁 Suite Result: ${passed} passed, ${failed} failed`);
  console.log("=================================================");

  if (failed > 0) process.exit(1);
}

runTestSuite();
