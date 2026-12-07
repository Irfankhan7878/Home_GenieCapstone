import { neon } from "@neondatabase/serverless";
import * as dotenv from "dotenv";

dotenv.config({ path: "./backend/.env" });
const sql = neon(process.env.DATABASE_URL);

async function testWaterfall() {
  console.log("=== Testing Cascading Worker Allocation Waterfall ===");

  // 1. Find a company
  const companies = await sql`
    SELECT u.id, u.name, cp.organization_name 
    FROM users u 
    JOIN company_profiles cp ON u.id = cp.user_id 
    LIMIT 1
  `;
  if (companies.length === 0) {
    console.error("No company found.");
    process.exit(1);
  }
  const company = companies[0];
  console.log(`\n🏢 Found Company: ${company.organization_name || company.name} (${company.id})`);

  // 2. Find enrolled workers
  const enrolledWorkers = await sql`
    SELECT cw.worker_user_id, u.name, u.email
    FROM company_workers cw
    JOIN users u ON cw.worker_user_id = u.id
    WHERE cw.company_user_id = ${company.id} AND cw.status = 'active'
    LIMIT 5
  `;
  console.log(`👷 Enrolled Active Workers (${enrolledWorkers.length}):`);
  enrolledWorkers.forEach((w, i) => console.log(`   Worker ${i + 1}: ${w.name} (${w.worker_user_id})`));

  // 3. Find a customer and a service
  const [customer] = await sql`SELECT id, name FROM users WHERE role = 'user' LIMIT 1`;
  const [service] = await sql`SELECT id, title, base_price, category FROM services LIMIT 1`;
  console.log(`\n👤 Customer: ${customer.name} (${customer.id})`);
  console.log(`🛠️ Service: ${service.title} (₹${service.base_price})`);

  // 4. Create a test booking
  const reqNum = `REQ-TEST-${Date.now().toString().slice(-4)}`;
  const [booking] = await sql`
    INSERT INTO bookings (
      user_id, company_id, service_id, request_number, booking_date, time_slot, 
      address, status, total_amount, escrow_status, escrow_amount, declined_worker_ids
    ) VALUES (
      ${customer.id}, ${company.id}, ${service.id}, ${reqNum}, '2026-10-25', '10:00 AM',
      ${JSON.stringify({ line1: "123 Main St", city: "Chandigarh", state: "Punjab", postalCode: "160022", country: "India" })}::jsonb,
      'pending', ${service.base_price}, 'held', ${service.base_price}, '[]'::jsonb
    ) RETURNING *
  `;
  console.log(`\n📋 Created Test Booking #${reqNum} (${booking.id}) with status 'pending'`);

  // Create payment record
  await sql`
    INSERT INTO payments (user_id, booking_id, amount, currency, payment_method, status, escrow_status, transaction_id)
    VALUES (${customer.id}, ${booking.id}, ${service.base_price}, 'INR', 'UPI', 'escrow_held', 'held', 'TXN_TEST_123')
  `;

  console.log("\n✅ Test booking and payment created. You can verify and test this in your browser!");
  return booking.id;
}

testWaterfall().catch(console.error);
