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

// Edge-compatible PBKDF2 hash generator matching crypto.ts
async function hashPasswordNode(password) {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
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
      iterations: 100000,
      hash: "SHA-256",
    },
    passwordKey,
    256
  );

  const saltHex = Array.from(salt).map((b) => b.toString(16).padStart(2, "0")).join("");
  const hashHex = Array.from(new Uint8Array(derivedBits)).map((b) => b.toString(16).padStart(2, "0")).join("");

  return `pbkdf2$100000$${saltHex}$${hashHex}`;
}

async function applyMigration() {
  console.log("🚀 Applying Police Verification subsystem migration to Neon Database...");

  try {
    // 1. Create company_verifications table
    await sql`
      CREATE TABLE IF NOT EXISTS company_verifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        reference_number VARCHAR(50) NOT NULL UNIQUE,
        company_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        company_name VARCHAR(255) NOT NULL,
        cin VARCHAR(100) NOT NULL,
        company_type VARCHAR(100) NOT NULL,
        registration_date VARCHAR(50),
        address TEXT NOT NULL,
        city VARCHAR(100) NOT NULL,
        state VARCHAR(100) NOT NULL,
        contact_email VARCHAR(255) NOT NULL,
        contact_phone VARCHAR(50) NOT NULL,
        authorized_person JSONB,
        request_date VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        police_station VARCHAR(255) NOT NULL DEFAULT 'Central Police Station, Sector 22, Chandigarh',
        station_district VARCHAR(255) NOT NULL DEFAULT 'Chandigarh Central Division',
        remarks TEXT DEFAULT '',
        rejection_reason TEXT DEFAULT '',
        verified_at VARCHAR(50),
        documents JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ company_verifications table ready");

    // 2. Create worker_applications table
    await sql`
      CREATE TABLE IF NOT EXISTS worker_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        worker_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        company_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_role VARCHAR(100) NOT NULL,
        cover_note TEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'applied',
        batch_order_id VARCHAR(50),
        police_request_id VARCHAR(50),
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ worker_applications table ready");

    // 3. Create police_worker_verifications table
    await sql`
      CREATE TABLE IF NOT EXISTS police_worker_verifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        reference_number VARCHAR(50) NOT NULL UNIQUE,
        batch_order_id VARCHAR(50) NOT NULL,
        company_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        worker_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        application_id UUID REFERENCES worker_applications(id) ON DELETE SET NULL,
        worker_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        dob VARCHAR(50),
        address TEXT NOT NULL,
        city VARCHAR(100) NOT NULL,
        state VARCHAR(100) NOT NULL,
        id_type VARCHAR(100) NOT NULL DEFAULT 'Aadhaar Card',
        masked_id_number VARCHAR(100) NOT NULL,
        company_name VARCHAR(255) NOT NULL,
        company_location VARCHAR(255) NOT NULL,
        job_role VARCHAR(100) NOT NULL,
        job_type VARCHAR(150) DEFAULT 'Commercial Workforce Contract',
        request_date VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        police_station VARCHAR(255) NOT NULL DEFAULT 'Central Police Station, Sector 22, Chandigarh',
        station_district VARCHAR(255) NOT NULL DEFAULT 'Chandigarh Central Division',
        remarks TEXT DEFAULT '',
        rejection_reason TEXT DEFAULT '',
        verified_at VARCHAR(50),
        documents JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `;
    console.log("  ✓ police_worker_verifications table ready");

    // 4. Ensure the SINGLE FIXED POLICE ACCOUNT
    const policeEmail = process.env.POLICE_SEED_EMAIL || "police@karmika.gov.in";
    const policeUsername = process.env.POLICE_SEED_USERNAME || "police_headquarters";
    const policePasswordPlain = process.env.POLICE_SEED_PASSWORD;
    if (!policePasswordPlain) {
      throw new Error("POLICE_SEED_PASSWORD environment variable is required to seed the police authority account.");
    }

    const existingPolice = await sql`
      SELECT id, email, username FROM users WHERE email = ${policeEmail} OR username = ${policeUsername} LIMIT 1;
    `;

    const policeHash = await hashPasswordNode(policePasswordPlain);
    if (existingPolice.length === 0) {
      await sql`
        INSERT INTO users (
          name, username, email, phone_number, password_hash, role, onboarding_completed, created_at, updated_at
        ) VALUES (
          'Inspector R. S. Rathore (SHO)',
          ${policeUsername},
          ${policeEmail},
          '+91 172 270 0412',
          ${policeHash},
          'police',
          true,
          NOW(),
          NOW()
        );
      `;
      console.log("  ✓ Created fixed Police Authority Account:");
      console.log(`      Email:    ${policeEmail}`);
      console.log(`      Username: ${policeUsername}`);
      console.log(`      Role:     police (onboardingCompleted: true)`);
    } else {
      // Ensure role is police, password hash matches, and onboardingCompleted is true
      await sql`
        UPDATE users 
        SET role = 'police', password_hash = ${policeHash}, onboarding_completed = true, updated_at = NOW()
        WHERE id = ${existingPolice[0].id};
      `;
      console.log("  ✓ Fixed Police Authority Account verified, password updated from POLICE_SEED_PASSWORD, and role set to 'police'");
    }

    // 5. Seed baseline company and worker verification requests if tables are empty
    const existingCompanyReqs = await sql`SELECT count(*)::int as count FROM company_verifications;`;
    if (existingCompanyReqs[0].count === 0) {
      console.log("  ⏳ Seeding initial company verification records...");
      await sql`
        INSERT INTO company_verifications (
          reference_number, company_name, cin, company_type, registration_date, address, city, state,
          contact_email, contact_phone, authorized_person, request_date, status, police_station, station_district,
          remarks, rejection_reason, verified_at, documents
        ) VALUES 
        (
          'CR-2041', 'ABC Labour Cooperative Society Ltd.', 'COOP-CH-2021-89412', 'Worker Cooperative / Labour Society',
          '14 Feb 2021', 'SCO 142-143, Sector 22-B', 'Chandigarh', 'Chandigarh (UT)', 'compliance@abclabourcoop.in', '+91 172 284 9012',
          '{"name": "Dr. Gurmeet Singh Dhillon", "designation": "Managing Director & Secretary", "phone": "+91 98140 76543", "email": "md@abclabourcoop.in"}'::jsonb,
          '11 Sep 2026', 'pending', 'Sector 17 Police Station (Economic Offences Wing)', 'Central District Chandigarh',
          '', '', NULL,
          '[{"id": "cdoc_1", "title": "State Cooperative Registration Certificate", "type": "Statutory Registration", "status": "Attached", "filename": "coop_reg_chd_89412.pdf", "date": "11 Sep 2026"}, {"id": "cdoc_2", "title": "Commercial Head Office Lease Deed", "type": "Address Proof", "status": "Attached", "filename": "lease_sco142_sec22.pdf", "date": "11 Sep 2026"}]'::jsonb
        ),
        (
          'CR-2042', 'Apex Facility Management Cooperative', 'PB-COOP-2019-33120', 'Multi-Service Workforce Cooperative',
          '03 Nov 2019', 'Plot 45, Sector 82, JLPL Industrial Area', 'Mohali', 'Punjab', 'admin@apexfacility.coop', '+91 172 509 2311',
          '{"name": "Smt. Manpreet Kaur Gill", "designation": "President & Chief Operating Officer", "phone": "+91 98760 12345", "email": "president@apexfacility.coop"}'::jsonb,
          '10 Sep 2026', 'pending', 'Sohana Police Station, SAS Nagar', 'Mohali Urban Sub-Division',
          '', '', NULL,
          '[{"id": "cdoc_1", "title": "Cooperative Society Certificate", "type": "Statutory Registration", "status": "Attached", "filename": "coop_cert_apex.pdf", "date": "10 Sep 2026"}]'::jsonb
        ),
        (
          'CR-2035', 'Chandigarh Heritage Restorations Society', 'COOP-CH-2017-10492', 'Artisanal Restoration Collective',
          '18 Aug 2017', 'SCO 88, Sector 17-C', 'Chandigarh', 'Chandigarh (UT)', 'legal@heritagecrafts.org', '+91 172 271 9901',
          '{"name": "Ar. Devinder Pal Singh", "designation": "Honorary Secretary", "phone": "+91 98150 99881", "email": "secretary@heritagecrafts.org"}'::jsonb,
          '20 Aug 2026', 'approved', 'Sector 17 Central Police Station', 'Central District Chandigarh',
          'Commercial office verified and statutory registrar records authenticated.', '', '25 Aug 2026',
          '[{"id": "cdoc_1", "title": "Registration Certificate", "type": "Statutory Registration", "status": "Verified", "filename": "reg_chd_heritage.pdf", "date": "20 Aug 2026"}]'::jsonb
        ),
        (
          'CR-2028', 'NorthStar Manpower Agency (Unregistered Syndicate)', 'PENDING-REG-9912', 'Private Manpower Contractor',
          '01 Jun 2024', 'Basement 4, Sector 45-C', 'Chandigarh', 'Chandigarh (UT)', 'contact@northstaragency.in', '+91 98111 00223',
          '{"name": "Vikas Aggarwal", "designation": "Proprietor", "phone": "+91 98111 00223", "email": "vikas@northstaragency.in"}'::jsonb,
          '08 Aug 2026', 'rejected', 'Sector 34 Police Station, Chandigarh', 'South District Chandigarh',
          'Entity failed physical verification. No statutory labour licence found.', 'Fake Registration Documents Submitted / No Labour License', '12 Aug 2026',
          '[{"id": "cdoc_1", "title": "Purported Labour Licence", "type": "Statutory Registration", "status": "Flagged", "filename": "fake_licence_northstar.pdf", "date": "08 Aug 2026"}]'::jsonb
        );
      `;
      console.log("  ✓ Seeded baseline company verification records");
    }

    const existingWorkerReqs = await sql`SELECT count(*)::int as count FROM police_worker_verifications;`;
    if (existingWorkerReqs[0].count === 0) {
      console.log("  ⏳ Seeding initial worker verification records...");
      await sql`
        INSERT INTO police_worker_verifications (
          reference_number, batch_order_id, worker_name, phone, dob, address, city, state, id_type, masked_id_number,
          company_name, company_location, job_role, job_type, request_date, status, police_station, station_district,
          remarks, rejection_reason, verified_at, documents
        ) VALUES 
        (
          'WR-1024', 'ORD-2026-901', 'Rahul Sharma', '+91 98765 41024', '14 May 1994', 'H.No. 412, Sector 22-B',
          'Chandigarh', 'Chandigarh (UT)', 'Aadhaar Card', 'XXXX-XXXX-8921',
          'ABC Labour Cooperative Society Ltd.', 'Sector 22, Chandigarh', 'Senior Electrical Technician', 'Commercial Maintenance Contract',
          '11 Sep 2026', 'pending', 'Sector 22 Central Police Station, Chandigarh', 'Chandigarh Central Division',
          '', '', NULL,
          '[{"id": "doc_1", "title": "National Identity Proof (Aadhaar)", "type": "Identity Proof", "status": "Attached", "filename": "aadhaar_rahul_sharma_masked.pdf", "date": "11 Sep 2026"}]'::jsonb
        ),
        (
          'WR-1025', 'ORD-2026-901', 'Priya Singh', '+91 98112 55025', '22 Aug 1997', 'Plot 78, Phase 7, Industrial Area',
          'Mohali', 'Punjab', 'Voter Identity Card', 'EPIC-PB-XXXX-4412',
          'Apex Facility Management Cooperative', 'Phase 7, Mohali', 'Plumbing & Pipe Network Specialist', 'Residential Water Infrastructure',
          '10 Sep 2026', 'pending', 'Phase 7 Police Station, SAS Nagar', 'SAS Nagar Mohali Division',
          '', '', NULL,
          '[{"id": "doc_1", "title": "Voter Identity Card", "type": "Identity Proof", "status": "Attached", "filename": "voter_id_priya_singh.pdf", "date": "10 Sep 2026"}]'::jsonb
        ),
        (
          'WR-1026', 'ORD-2026-902', 'Amit Kumar', '+91 98450 78026', '03 Feb 1991', 'Flat 204, Green Enclave, Zirakpur',
          'Zirakpur', 'Punjab', 'Aadhaar Card', 'XXXX-XXXX-6345',
          'Metro Buildcon Labour Union', 'Zirakpur Bypass', 'Masonry & Concrete Craftsman', 'Urban High-Rise Infrastructure',
          '09 Sep 2026', 'pending', 'Zirakpur Main Police Station', 'Dera Bassi Sub-Division',
          '', '', NULL,
          '[{"id": "doc_1", "title": "Aadhaar Identity Verification", "type": "Identity Proof", "status": "Attached", "filename": "aadhaar_amit_kumar.pdf", "date": "09 Sep 2026"}]'::jsonb
        ),
        (
          'WR-1011', 'ORD-2026-880', 'Manoj Tiwari', '+91 98140 22011', '19 Sep 1989', 'H.No. 55, Sector 40-A',
          'Chandigarh', 'Chandigarh (UT)', 'Aadhaar Card', 'XXXX-XXXX-7781',
          'ABC Labour Cooperative Society Ltd.', 'Sector 22, Chandigarh', 'Certified High-Voltage Electrician', 'Industrial Substation Maintenance',
          '24 Aug 2026', 'approved', 'Sector 39 Police Station, Chandigarh', 'South District Chandigarh',
          'Clear local police beat check. Identity and residential credentials authentic.', '', '28 Aug 2026',
          '[{"id": "doc_1", "title": "Aadhaar Verification Copy", "type": "Identity Proof", "status": "Verified", "filename": "aadhaar_manoj.pdf", "date": "24 Aug 2026"}]'::jsonb
        ),
        (
          'WR-1008', 'ORD-2026-850', 'Kishore Yadav', '+91 97123 99008', '11 Jul 1993', 'Plot 18, Dadu Majra Colony',
          'Chandigarh', 'Chandigarh (UT)', 'Aadhaar Card', 'XXXX-XXXX-9102',
          'Shivalik Infra Works Ltd.', 'Industrial Area Phase 2, Chandigarh', 'Site Security & Material Guard', 'Warehouse Guarding',
          '18 Aug 2026', 'rejected', 'Sector 39 Police Station, Chandigarh', 'South District Chandigarh',
          'Active chargesheet recorded under Section 380 IPC pending at judicial magistrate court.', 'Criminal Record Found / Pending Charges', '21 Aug 2026',
          '[{"id": "doc_1", "title": "Aadhaar Copy", "type": "Identity Proof", "status": "Flagged", "filename": "aadhaar_kishore.pdf", "date": "18 Aug 2026"}]'::jsonb
        );
      `;
      console.log("  ✓ Seeded baseline worker verification records");
    }

    console.log("🎉 Police Verification migration and seed completed successfully!");
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

applyMigration();
