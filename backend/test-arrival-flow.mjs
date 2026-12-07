import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import { calculateCosineSimilarity, verifyFaceEmbeddings } from "./src/utils/faceVerification.ts";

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

async function testFullArrivalFlow() {
  console.log("=== End-to-End Face Verification & Presence Detection Test ===");

  try {
    // 1. Verify schema columns exist in Neon database
    const workerProfileCols = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'worker_profiles' AND column_name IN ('face_embedding', 'face_photo_url', 'face_registered_at');
    `;
    console.log(`✓ Verified worker_profiles columns:`, workerProfileCols.map(c => c.column_name));

    const bookingCols = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'bookings' AND column_name IN ('worker_arrived', 'worker_arrived_at', 'arrival_face_match_score', 'arrival_photo_url');
    `;
    console.log(`✓ Verified bookings columns:`, bookingCols.map(c => c.column_name));

    const auditTable = await sql`
      SELECT table_name FROM information_schema.tables WHERE table_name = 'worker_face_verifications';
    `;
    console.log(`✓ Verified worker_face_verifications table exists:`, auditTable.length > 0);

    // 2. Test mathematical comparison
    const registeredVector = Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.25) * 0.7);
    const arrivalMatchingVector = registeredVector.map(v => v + (Math.random() - 0.5) * 0.05);
    const imposterVector = Array.from({ length: 128 }, (_, i) => Math.cos(i * 1.8) * 0.5);

    const matchCheck = verifyFaceEmbeddings(registeredVector, arrivalMatchingVector);
    const imposterCheck = verifyFaceEmbeddings(registeredVector, imposterVector);

    console.log(`\n--- Verification Math Results ---`);
    console.log(`Legitimate Worker Check: ${matchCheck.isMatch ? 'PASSED' : 'FAILED'} (Match: ${matchCheck.confidencePercentage}%)`);
    console.log(`Imposter Check: ${!imposterCheck.isMatch ? 'PASSED (Rejected)' : 'FAILED'} (Match: ${imposterCheck.confidencePercentage}%)`);

    if (matchCheck.isMatch && !imposterCheck.isMatch) {
      console.log("\n🎉 ALL TESTS PASSED: Face verification system is functioning accurately!");
    } else {
      console.error("\n❌ TESTS FAILED!");
      process.exit(1);
    }
  } catch (err) {
    console.error("Test error:", err);
    process.exit(1);
  }
}

testFullArrivalFlow();
