import pkg from 'pg';
const { Client } = pkg;
import dotenv from 'dotenv';
import fs from 'fs';

// Read .dev.vars manually
const envConfig = dotenv.parse(fs.readFileSync('.dev.vars'))
for (const k in envConfig) {
  process.env[k] = envConfig[k]
}

async function fixDb() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log("Connected to database.");

    // Add missing columns to users table
    const queries = [
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "account_status" varchar(50) DEFAULT 'ACTIVE' NOT NULL;`,
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "blocked_at" timestamp with time zone;`,
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "blocked_until" timestamp with time zone;`,
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "block_reason" text DEFAULT '';`,
      `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "blocked_by" varchar(255);`
    ];

    for (const q of queries) {
      console.log("Executing:", q);
      await client.query(q);
      console.log("Success.");
    }
    
    console.log("All columns added successfully!");
  } catch (error) {
    console.error("Error executing queries:", error);
  } finally {
    await client.end();
  }
}

fixDb();
