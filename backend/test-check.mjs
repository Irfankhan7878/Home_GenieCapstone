import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

const sql = neon(process.env.DATABASE_URL);

async function check() {
  const users = await sql`
    SELECT id, name, email, role, onboarding_completed, created_at 
    FROM users 
    WHERE role = 'company' 
    ORDER BY created_at DESC 
    LIMIT 5;
  `;
  console.log("Company users in users table:", users);

  const verifs = await sql`
    SELECT id, reference_number, company_user_id, company_name, status, created_at 
    FROM company_verifications 
    ORDER BY created_at DESC 
    LIMIT 10;
  `;
  console.log("Company verifications in DB:", verifs);
}

check();
