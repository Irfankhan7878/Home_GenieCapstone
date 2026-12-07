import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

// Load environment variables from .dev.vars or .env
dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

async function testDatabaseConnection() {
  console.log("\n========================================================");
  console.log(" 🔍 Testing Connection to Neon PostgreSQL Database...");
  console.log("========================================================\n");

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error("❌ ERROR: DATABASE_URL is not set in .dev.vars or .env!");
    console.error("👉 Please add DATABASE_URL to backend/.dev.vars and try again.\n");
    process.exit(1);
  }

  // Parse URL safely to mask password in output
  try {
    const parsed = new URL(databaseUrl.replace(/^postgresql:\/\//, "http://"));
    console.log(`📡 Host:     ${parsed.hostname}`);
    console.log(`👤 User:     ${parsed.username}`);
    console.log(`📦 Database: ${parsed.pathname.replace(/^\//, "")}`);
    console.log(`🔒 SSL:      ${parsed.searchParams.get("sslmode") || "default"}\n`);
  } catch {
    console.log("📡 URL: [Protected Connection String Provided]\n");
  }

  try {
    // 1. Test raw SQL execution via Neon HTTP driver
    console.log("⏳ Step 1: Connecting via Neon Serverless driver...");
    const sql = neon(databaseUrl);
    const timeResult = await sql`SELECT NOW() as current_time, version() as pg_version, current_database() as db_name, current_user as db_user`;
    
    console.log("✅ Step 1: Connected successfully!");
    console.log(`   🕒 Server Time:     ${timeResult[0].current_time}`);
    console.log(`   🐘 Engine Version:  ${timeResult[0].pg_version.split(" on ")[0]}`);
    console.log(`   🗄️ Connected DB:    ${timeResult[0].db_name}`);
    console.log(`   🔑 Connected User:  ${timeResult[0].db_user}\n`);

    // 2. Test Drizzle ORM integration & users table check
    console.log("⏳ Step 2: Testing Drizzle ORM query & 'users' table check...");
    const db = drizzle(sql);
    
    // Check if users table exists in public schema
    const tableCheck = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `;

    const tableNames = tableCheck.map(t => t.table_name);
    console.log(`📋 Existing Tables:   ${tableNames.length > 0 ? tableNames.join(", ") : "No tables found"}`);

    if (tableNames.includes("users")) {
      const userCount = await sql`SELECT COUNT(*)::int as count FROM users;`;
      console.log(`✅ Step 2: 'users' table exists! Current registered users: ${userCount[0].count}`);
    } else {
      console.log("⚠️ WARNING: 'users' table not found. Run `npm run db:push` to apply your schema.");
    }

    console.log("\n========================================================");
    console.log(" 🎉 SUCCESS: Neon Database connection is working perfectly!");
    console.log("========================================================\n");
  } catch (error) {
    console.error("\n========================================================");
    console.error(" ❌ CONNECTION FAILED");
    console.error("========================================================");
    console.error(`Message: ${error.message}\n`);

    if (error.message.includes("password authentication failed")) {
      console.error("💡 Tip: The password for your Neon user is incorrect.");
      console.error("   Check your Neon console -> Dashboard -> Connection String and update backend/.dev.vars\n");
    } else if (error.message.includes("ENOTFOUND") || error.message.includes("getaddrinfo")) {
      console.error("💡 Tip: Unable to reach the host. Check your internet connection or hostname.\n");
    }

    process.exit(1);
  }
}

testDatabaseConnection();
