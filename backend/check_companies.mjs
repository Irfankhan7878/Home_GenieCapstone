import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.dev.vars' });
dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL environment variable is required');
}

const sql = neon(databaseUrl);

async function check() {
  const users = await sql`SELECT id, name, role FROM users WHERE role = 'company'`;
  console.log("Users with company role:", users);
  
  const profiles = await sql`SELECT user_id, organization_name, organization_type FROM company_profiles`;
  console.log("Company Profiles:", profiles);

  const locations = await sql`SELECT company_profile_id, label, address FROM company_locations`;
  console.log("Company Locations:", locations);
}

check().catch(console.error);
