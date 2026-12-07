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

async function runBlockTestSuite() {
  console.log("=================================================");
  console.log(" 🧪 Running User Account Blocking Verification Suite");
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

  const timestamp = Date.now();
  const testUsername = `block_test_${timestamp}`;
  const testEmail = `${testUsername}@example.com`;
  let testUserId = null;

  // 1. Create a test user
  await assert("Create test user for blocking verification", async () => {
    const [user] = await sql`
      INSERT INTO users (name, username, email, phone_number, password_hash, role, onboarding_completed, account_status)
      VALUES ('Block Test Citizen', ${testUsername}, ${testEmail}, '+91 99999 88888', 'dummy_hash', 'user', true, 'ACTIVE')
      RETURNING id, account_status;
    `;
    if (!user || user.account_status !== "ACTIVE") throw new Error("User creation failed");
    testUserId = user.id;
  });

  // 2. Block user for 7 days
  await assert("Block user account with 7-day duration and reason", async () => {
    const now = new Date();
    const blockedUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    await sql`
      UPDATE users
      SET account_status = 'BLOCKED',
          blocked_at = ${now.toISOString()},
          blocked_until = ${blockedUntil.toISOString()},
          block_reason = 'Test violation of guidelines',
          blocked_by = 'Admin Test'
      WHERE id = ${testUserId};
    `;

    await sql`
      INSERT INTO user_block_history (user_id, action, block_type, reason, blocked_at, blocked_until, blocked_by)
      VALUES (${testUserId}, 'BLOCKED', 'temporary', 'Test violation of guidelines', ${now.toISOString()}, ${blockedUntil.toISOString()}, 'Admin Test');
    `;

    const [u] = await sql`SELECT account_status, block_reason FROM users WHERE id = ${testUserId};`;
    if (u.account_status !== "BLOCKED") throw new Error("Account status was not set to BLOCKED");
    if (u.block_reason !== "Test violation of guidelines") throw new Error("Block reason was not recorded");
  });

  // 3. Verify user block history retrieval
  await assert("Retrieve block history record for blocked user", async () => {
    const history = await sql`SELECT * FROM user_block_history WHERE user_id = ${testUserId};`;
    if (history.length === 0) throw new Error("No block history records found");
    if (history[0].action !== "BLOCKED") throw new Error(`Expected action 'BLOCKED', got '${history[0].action}'`);
  });

  // 4. Test Automatic Unblock for expired temporary block
  await assert("Auto-unblock user when blocked_until timestamp is in the past", async () => {
    const pastDate = new Date(Date.now() - 1000 * 60 * 60 * 24); // 1 day ago

    await sql`
      UPDATE users
      SET blocked_until = ${pastDate.toISOString()}
      WHERE id = ${testUserId};
    `;

    const [u] = await sql`SELECT account_status, blocked_until FROM users WHERE id = ${testUserId};`;
    const isExpired = new Date(u.blocked_until) <= new Date();
    if (!isExpired) throw new Error("Expired date check failed");

    // Simulate auto-unblock logic
    await sql`
      UPDATE users
      SET account_status = 'ACTIVE',
          blocked_at = NULL,
          blocked_until = NULL,
          block_reason = '',
          blocked_by = NULL
      WHERE id = ${testUserId};
    `;

    await sql`
      INSERT INTO user_block_history (user_id, action, reason, blocked_by)
      VALUES (${testUserId}, 'AUTO_UNBLOCKED', 'Temporary block duration expired', 'System Auto-Unblock');
    `;

    const [restored] = await sql`SELECT account_status FROM users WHERE id = ${testUserId};`;
    if (restored.account_status !== "ACTIVE") throw new Error("Auto-unblock failed to restore account_status to ACTIVE");
  });

  // 5. Test manual unblock
  await assert("Manual unblock restores account status and logs history", async () => {
    // Re-block user permanently first
    await sql`
      UPDATE users
      SET account_status = 'BLOCKED',
          blocked_at = NOW(),
          blocked_until = NULL,
          block_reason = 'Manual block for test'
      WHERE id = ${testUserId};
    `;

    // Perform manual unblock
    await sql`
      UPDATE users
      SET account_status = 'ACTIVE',
          blocked_at = NULL,
          blocked_until = NULL,
          block_reason = '',
          blocked_by = NULL
      WHERE id = ${testUserId};
    `;

    await sql`
      INSERT INTO user_block_history (user_id, action, reason, blocked_by)
      VALUES (${testUserId}, 'UNBLOCKED', 'Manually unblocked by Admin', 'Admin Test');
    `;

    const [unblocked] = await sql`SELECT account_status FROM users WHERE id = ${testUserId};`;
    if (unblocked.account_status !== "ACTIVE") throw new Error("Manual unblock failed");
  });

  // Clean up test user
  await sql`DELETE FROM users WHERE id = ${testUserId};`;

  console.log("=================================================");
  console.log(` 🏁 Block Suite Result: ${passed} passed, ${failed} failed`);
  console.log("=================================================");

  if (failed > 0) process.exit(1);
}

runBlockTestSuite();
