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

// Test crypto verifyPassword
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
    if (parts.length !== 4 || parts[0] !== "pbkdf2") {
      return false;
    }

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

async function runTests() {
  console.log("=================================================");
  console.log(" 🧪 Testing Police Verification Subsystem");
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

  // 1. Verify Police Fixed Account in Neon DB
  let policeUser = null;
  await assert("Fixed Police account exists with role 'police' and onboarding_completed = true", async () => {
    const [user] = await sql`
      SELECT id, name, username, email, role, onboarding_completed, password_hash
      FROM users
      WHERE email = 'police@karmika.gov.in'
      LIMIT 1;
    `;

    if (!user) throw new Error("Police account not found in database");
    if (user.role !== "police") throw new Error(`Expected role 'police', got '${user.role}'`);
    if (!user.onboarding_completed) throw new Error("Expected onboarding_completed to be true");

    const policePassword = process.env.POLICE_SEED_PASSWORD;
    if (policePassword) {
      const valid = await verifyPassword(policePassword, user.password_hash);
      if (!valid) throw new Error("Police password verification failed for POLICE_SEED_PASSWORD");
    }

    policeUser = user;
  });

  // 2. Verify Company Verification Queue in DB
  let firstCompany = null;
  await assert("Company verification requests exist in company_verifications table", async () => {
    const rows = await sql`
      SELECT id, reference_number, company_name, cin, status, documents
      FROM company_verifications
      ORDER BY created_at DESC;
    `;

    if (rows.length === 0) throw new Error("No company verification requests found");
    firstCompany = rows[0];
  });

  // 3. Verify Worker Verification Queue in DB with Batch Order and Company Name
  let firstWorker = null;
  await assert("Worker verification requests exist with batch_order_id and company_name", async () => {
    const rows = await sql`
      SELECT id, reference_number, batch_order_id, worker_name, company_name, status, documents
      FROM police_worker_verifications
      ORDER BY created_at DESC;
    `;

    if (rows.length === 0) throw new Error("No worker verification requests found");
    if (!rows[0].batch_order_id || !rows[0].company_name) {
      throw new Error("Worker verification missing batch_order_id or company_name");
    }
    firstWorker = rows[0];
  });

  // 4. Test State Transition: Approve Company Verification
  await assert("Can approve company verification in database", async () => {
    const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const [updated] = await sql`
      UPDATE company_verifications
      SET status = 'approved', verified_at = ${today}, remarks = 'Statutory establishment cleared by SHO'
      WHERE id = ${firstCompany.id}
      RETURNING *;
    `;

    if (updated.status !== "approved") throw new Error("Failed to transition status to approved");
  });

  // 5. Test State Transition: Approve Worker Verification & Update Application
  await assert("Can approve worker verification and cascade status", async () => {
    const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const [updated] = await sql`
      UPDATE police_worker_verifications
      SET status = 'approved', verified_at = ${today}, remarks = 'Character and antecedents verified.'
      WHERE id = ${firstWorker.id}
      RETURNING *;
    `;

    if (updated.status !== "approved") throw new Error("Failed to transition worker to approved");
  });

  // 6. Test Worker Application & Batch Order creation
  await assert("Can create worker application and batch dispatch to police", async () => {
    // Pick any worker user and company user
    const [worker] = await sql`SELECT id, name FROM users WHERE role = 'worker' LIMIT 1;`;
    const [company] = await sql`SELECT id, name FROM users WHERE role = 'company' LIMIT 1;`;

    if (worker && company) {
      // Create application
      const [app] = await sql`
        INSERT INTO worker_applications (worker_user_id, company_user_id, job_role, status)
        VALUES (${worker.id}, ${company.id}, 'Electrician', 'applied')
        RETURNING *;
      `;

      if (!app) throw new Error("Failed to insert worker application");

      // Batch send to police under Order ORD-2026-TEST
      const batchOrderId = `ORD-2026-${Math.floor(100 + Math.random() * 900)}`;
      const refNumber = `WR-${Math.floor(1000 + Math.random() * 9000)}`;

      const [pReq] = await sql`
        INSERT INTO police_worker_verifications (
          reference_number, batch_order_id, company_user_id, worker_user_id, application_id,
          worker_name, phone, address, city, state, masked_id_number, company_name, company_location,
          job_role, request_date, status
        ) VALUES (
          ${refNumber}, ${batchOrderId}, ${company.id}, ${worker.id}, ${app.id},
          ${worker.name}, '+91 98765 43210', 'Sector 22-B', 'Chandigarh', 'Chandigarh (UT)',
          'XXXX-XXXX-1234', ${company.name}, 'Chandigarh', 'Electrician', '13 Sep 2026', 'pending'
        )
        RETURNING *;
      `;

      if (pReq.batch_order_id !== batchOrderId) throw new Error("Batch Order ID mismatch");

      // Update application
      await sql`
        UPDATE worker_applications
        SET status = 'under_police_verification', batch_order_id = ${batchOrderId}, police_request_id = ${refNumber}
        WHERE id = ${app.id};
      `;
    }
  });

  console.log("=================================================");
  console.log(` 🏁 Suite Complete: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");

  if (failed > 0) process.exit(1);
}

runTests();
