const { Client } = require('pg');
const dotenv = require('dotenv');

dotenv.config({ path: '.dev.vars' });
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

async function main() {
  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    await client.connect();
    console.log('Connected to db');

    await client.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "reset_password_token" varchar(255);`);
    console.log('Added reset_password_token');

    await client.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "reset_password_expires" timestamp with time zone;`);
    console.log('Added reset_password_expires');

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.end();
  }
}

main();
