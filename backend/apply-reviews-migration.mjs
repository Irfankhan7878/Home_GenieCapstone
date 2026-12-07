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

async function applyReviewsMigration() {
  console.log("🚀 Checking and updating 'reviews' table in Neon Database...");

  try {
    const existingCols = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'reviews';
    `;
    console.log("Existing columns in reviews:", existingCols.map(c => c.column_name));

    await sql`
      ALTER TABLE reviews
      ADD COLUMN IF NOT EXISTS company_profile_id UUID REFERENCES company_profiles(id) ON DELETE CASCADE,
      ADD COLUMN IF NOT EXISTS target_type TEXT NOT NULL DEFAULT 'worker';
    `;
    console.log("  ✓ Added company_profile_id and target_type to reviews table if not present");

    const updatedCols = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'reviews';
    `;
    console.log("Updated columns in reviews:", updatedCols.map(c => c.column_name));
    console.log("🎉 Migration completed successfully!");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyReviewsMigration();
