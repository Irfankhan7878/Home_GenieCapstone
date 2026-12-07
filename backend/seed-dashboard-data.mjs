import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import crypto from "crypto";

dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

const sql = neon(process.env.DATABASE_URL);

// Realistic customer profiles
const CUSTOMERS = [
  { name: "Aarav Sharma", email: "aarav.sharma@gmail.com", phone: "9814023451", location: "Sector 17-C, Chandigarh" },
  { name: "Priya Patel", email: "priya.patel@outlook.com", phone: "9872187654", location: "Phase 7, Mohali" },
  { name: "Vikram Malhotra", email: "v.malhotra@yahoo.com", phone: "9888234567", location: "Sector 35-B, Chandigarh" },
  { name: "Sunita Verma", email: "sunita.verma@gmail.com", phone: "9417345678", location: "Sector 22-A, Chandigarh" },
  { name: "Rahul Mehra", email: "rahul.mehra92@gmail.com", phone: "9815098765", location: "Sector 8, Panchkula" },
  { name: "Ananya Sen", email: "ananya.sen@gmail.com", phone: "9876012345", location: "Model Town, Chandigarh" },
  { name: "Rohit Kapoor", email: "rohit.kapoor@gmail.com", phone: "9780123456", location: "Phase 3B2, Mohali" },
  { name: "Neha Gupta", email: "neha.gupta88@gmail.com", phone: "9814456789", location: "Sector 43-B, Chandigarh" },
  { name: "Rajesh Nair", email: "rajesh.nair@hotmail.com", phone: "9888967890", location: "Sector 15, Panchkula" },
  { name: "Meera Iyer", email: "meera.iyer@gmail.com", phone: "9463012345", location: "Sector 9-D, Chandigarh" },
  { name: "Amit Joshi", email: "amit.joshi@gmail.com", phone: "9872543210", location: "Phase 5, Mohali" },
  { name: "Deepak Reddy", email: "deepak.reddy@gmail.com", phone: "9814876543", location: "Sector 20, Chandigarh" },
  { name: "Kavita Rao", email: "kavita.rao@gmail.com", phone: "9888456712", location: "Sector 11-A, Chandigarh" },
  { name: "Ritu Choudhary", email: "ritu.choudhary@gmail.com", phone: "9417890123", location: "Phase 11, Mohali" },
  { name: "Sanjay Singhania", email: "sanjay.s@gmail.com", phone: "9815234567", location: "Sector 38-West, Chandigarh" }
];

// Realistic worker profiles across diverse trades
const WORKERS = [
  { name: "Ramesh Kumar", profession: "electrician", experience: 8, phone: "9876510001", area: "Sector 21, Chandigarh", gender: "male" },
  { name: "Gurpreet Singh", profession: "plumber", experience: 6, phone: "9876510002", area: "Phase 9, Mohali", gender: "male" },
  { name: "Manoj Verma", profession: "carpenter", experience: 7, phone: "9876510003", area: "Sector 12, Panchkula", gender: "male" },
  { name: "Harpreet Kaur", profession: "cleaner", experience: 5, phone: "9876510004", area: "Sector 40, Chandigarh", gender: "female" },
  { name: "Vikash Yadav", profession: "electrician", experience: 4, phone: "9876510005", area: "Phase 1, Mohali", gender: "male" },
  { name: "Mohammad Aslam", profession: "plumber", experience: 9, phone: "9876510006", area: "Manimajra, Chandigarh", gender: "male" },
  { name: "Suresh Das", profession: "painter", experience: 6, phone: "9876510007", area: "Sector 29, Chandigarh", gender: "male" },
  { name: "Ajay Rathore", profession: "electrician", experience: 5, phone: "9876510008", area: "Sector 4, Panchkula", gender: "male" },
  { name: "Balwinder Singh", profession: "carpenter", experience: 8, phone: "9876510009", area: "Phase 8, Mohali", gender: "male" },
  { name: "Karan Joshi", profession: "cleaner", experience: 4, phone: "9876510010", area: "Sector 45, Chandigarh", gender: "male" },
  { name: "Dinesh Chauhan", profession: "plumber", experience: 7, phone: "9876510011", area: "Phase 10, Mohali", gender: "male" },
  { name: "Pankaj Tiwari", profession: "painter", experience: 5, phone: "9876510012", area: "Sector 30, Chandigarh", gender: "male" },
  { name: "Satish Kumar", profession: "gardener", experience: 6, phone: "9876510013", area: "Sector 14, Panchkula", gender: "male" },
  { name: "Jaswinder Singh", profession: "carpenter", experience: 9, phone: "9876510014", area: "Phase 4, Mohali", gender: "male" },
  { name: "Mukesh Rawat", profession: "electrician", experience: 6, phone: "9876510015", area: "Sector 27, Chandigarh", gender: "male" },
  { name: "Santosh Sharma", profession: "plumber", experience: 5, phone: "9876510016", area: "Sector 37, Chandigarh", gender: "male" },
  { name: "Anita Devi", profession: "cleaner", experience: 4, phone: "9876510017", area: "Phase 6, Mohali", gender: "female" },
  { name: "Vijay Thapa", profession: "gardener", experience: 5, phone: "9876510018", area: "Sector 19, Chandigarh", gender: "male" },
  { name: "Kuldeep Saini", profession: "plumber", experience: 8, phone: "9876510019", area: "Sector 7, Panchkula", gender: "male" },
  { name: "Sanjay Rana", profession: "electrician", experience: 7, phone: "9876510020", area: "Phase 2, Mohali", gender: "male" }
];

const TIME_SLOTS = [
  "09:00 AM - 11:00 AM",
  "11:30 AM - 01:30 PM",
  "02:00 PM - 04:00 PM",
  "04:30 PM - 06:30 PM"
];

async function seed() {
  console.log("Starting database cleanup and meaningful data seed...");

  // 1. Find Company
  const companies = await sql`SELECT id, name FROM users WHERE role = 'company'`;
  if (companies.length === 0) {
    console.log("No company found. Please register and onboard a company first.");
    return;
  }

  // 2. Ensure Services Exist
  let services = await sql`SELECT id, title, category, base_price FROM services`;
  if (services.length === 0) {
    console.log("No services found. Seeding services...");
    await sql`
      INSERT INTO services (title, category, description, base_price, duration_minutes, icon_url)
      VALUES 
      ('Residential Electrical Repair & Wiring', 'electrician', 'General electrical maintenance.', 299, 60, 'https://cdn-icons-png.flaticon.com/512/2933/2933804.png'),
      ('Ceiling Fan & Light Fixture Installation', 'electrician', 'Mounting lights and fans.', 199, 45, 'https://cdn-icons-png.flaticon.com/512/2933/2933804.png'),
      ('Plumbing Leakage & Pipe Repair', 'plumber', 'Fix dripping faucets and drainage blocks.', 249, 60, 'https://cdn-icons-png.flaticon.com/512/963/963883.png'),
      ('Bathroom & Kitchen Fittings Installation', 'plumber', 'Installation of taps, showers and sinks.', 349, 90, 'https://cdn-icons-png.flaticon.com/512/963/963883.png'),
      ('Custom Furniture Repair & Carpentry', 'carpenter', 'Lock repair, hinge alignment, bed fixing.', 399, 90, 'https://cdn-icons-png.flaticon.com/512/3076/3076993.png'),
      ('Deep Home Cleaning & Disinfection', 'cleaner', 'Thorough vacuuming, scrubbing and descaling.', 999, 180, 'https://cdn-icons-png.flaticon.com/512/2954/2954893.png'),
      ('Interior Wall Painting & Touch-up', 'painter', 'High quality painting and stain touch-up.', 799, 120, 'https://cdn-icons-png.flaticon.com/512/1066/1066371.png'),
      ('Lawn Mowing & Garden Maintenance', 'gardener', 'Pruning shrubs, weed removal and edging.', 499, 90, 'https://cdn-icons-png.flaticon.com/512/1518/1518965.png')
    `;
    services = await sql`SELECT id, title, category, base_price FROM services`;
  }

  for (const company of companies) {
    const companyId = company.id;
    console.log(`\nProcessing Company: ${company.name} (${companyId})`);

    // 3. CLEAN UP ALL PREVIOUS DASHBOARD DATA FOR THIS COMPANY
    console.log("Cleaning up previous dashboard data and old test records...");
    
    // Delete reviews for this company's bookings
    await sql`
      DELETE FROM reviews 
      WHERE booking_id IN (SELECT id FROM bookings WHERE company_id = ${companyId})
         OR worker_profile_id IN (
           SELECT id FROM worker_profiles WHERE user_id IN (
             SELECT id FROM users WHERE name LIKE 'Worker %' OR email LIKE 'worker.seed%'
           )
         )
    `;
    
    // Delete all bookings for this company or old test users
    await sql`
      DELETE FROM bookings 
      WHERE company_id = ${companyId}
         OR user_id IN (SELECT id FROM users WHERE name = 'Test Customer' OR email LIKE 'customer.seed%' OR username LIKE 'testcust%')
         OR worker_id IN (SELECT id FROM users WHERE name LIKE 'Worker %' OR email LIKE 'worker.seed%' OR username LIKE 'worker%')
    `;

    await sql`
      DELETE FROM worker_availability 
      WHERE worker_id IN (SELECT id FROM users WHERE name LIKE 'Worker %' OR email LIKE 'worker.seed%')
    `;
    await sql`
      DELETE FROM company_workers 
      WHERE company_user_id = ${companyId}
         OR worker_user_id IN (SELECT id FROM users WHERE name LIKE 'Worker %' OR email LIKE 'worker.seed%')
    `;
    await sql`
      DELETE FROM worker_profiles 
      WHERE user_id IN (SELECT id FROM users WHERE name LIKE 'Worker %' OR email LIKE 'worker.seed%')
    `;

    // Delete old test users
    await sql`DELETE FROM users WHERE name = 'Test Customer' OR email LIKE 'customer.seed%' OR username LIKE 'testcust%'`;
    await sql`DELETE FROM users WHERE name LIKE 'Worker %' OR email LIKE 'worker.seed%' OR username LIKE 'worker%'`;

    console.log("Cleanup complete!");

    // 4. CREATE MEANINGFUL CUSTOMERS
    console.log("Creating realistic Indian customers...");
    const customerRecords = [];
    for (const c of CUSTOMERS) {
      const existing = await sql`SELECT id FROM users WHERE email = ${c.email}`;
      let customerId;
      if (existing.length > 0) {
        customerId = existing[0].id;
        await sql`UPDATE users SET name = ${c.name}, phone_number = ${c.phone} WHERE id = ${customerId}`;
      } else {
        customerId = crypto.randomUUID();
        const username = c.email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "");
        await sql`
          INSERT INTO users (id, name, username, email, phone_number, password_hash, role, onboarding_completed)
          VALUES (${customerId}, ${c.name}, ${username}, ${c.email}, ${c.phone}, 'hashed_pw', 'user', true)
        `;
      }
      customerRecords.push({ id: customerId, ...c });
    }

    // 5. CREATE MEANINGFUL WORKERS
    console.log("Creating realistic Indian workers with genuine trades...");
    const workerRecords = [];
    let workerIndex = 0;
    for (const w of WORKERS) {
      workerIndex++;
      const email = `${w.name.toLowerCase().replace(/\s+/g, ".")}${workerIndex}@karmika.org`;
      const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
      let workerId;
      if (existing.length > 0) {
        workerId = existing[0].id;
        await sql`UPDATE users SET name = ${w.name}, phone_number = ${w.phone} WHERE id = ${workerId}`;
      } else {
        workerId = crypto.randomUUID();
        const username = `worker_${w.name.toLowerCase().replace(/\s+/g, "_")}_${workerIndex}`;
        await sql`
          INSERT INTO users (id, name, username, email, phone_number, password_hash, role, onboarding_completed)
          VALUES (${workerId}, ${w.name}, ${username}, ${email}, ${w.phone}, 'hashed_pw', 'worker', true)
        `;
      }

      // Check/create worker profile
      const profExisting = await sql`SELECT id FROM worker_profiles WHERE user_id = ${workerId}`;
      let profileId;
      const workerAddress = {
        line1: w.area,
        city: "Chandigarh",
        state: "Punjab",
        postalCode: "160022",
        country: "India"
      };

      if (profExisting.length > 0) {
        profileId = profExisting[0].id;
        await sql`
          UPDATE worker_profiles 
          SET profession = ${w.profession}, experience = ${w.experience}, address = ${workerAddress}::jsonb
          WHERE id = ${profileId}
        `;
      } else {
        profileId = crypto.randomUUID();
        await sql`
          INSERT INTO worker_profiles (id, user_id, profession, date_of_birth, gender, profile, experience, address, service_radius)
          VALUES (
            ${profileId},
            ${workerId},
            ${w.profession},
            '1992-05-15',
            ${w.gender},
            ${'Verified technician with ' + w.experience + ' years of professional field experience.'},
            ${w.experience},
            ${workerAddress}::jsonb,
            25
          )
        `;
      }

      // Enroll in company
      await sql`
        INSERT INTO company_workers (id, company_user_id, worker_user_id, status)
        VALUES (${crypto.randomUUID()}, ${companyId}, ${workerId}, 'active')
        ON CONFLICT DO NOTHING
      `;

      // Set worker availability (first 17 available, last 3 offline)
      const isAvail = workerIndex <= 17;
      await sql`
        INSERT INTO worker_availability (id, worker_id, is_available_manual, auto_shift_enabled, shift_start, shift_end)
        VALUES (${crypto.randomUUID()}, ${workerId}, ${isAvail}, true, '09:00', '21:00')
        ON CONFLICT (worker_id) DO UPDATE SET is_available_manual = ${isAvail}
      `;

      workerRecords.push({ id: workerId, profileId, ...w });
    }

    // 6. CREATE REALISTIC SERVICE REQUESTS (BOOKINGS)
    console.log("Creating realistic service requests with genuine locations, dates, and clients...");
    
    // Dates relative to today
    const now = new Date();
    const formatDate = (offsetDays) => {
      const d = new Date(now.getTime() + offsetDays * 86400000);
      return d.toISOString().split('T')[0];
    };

    const bookingTemplates = [
      // NEW PENDING (Normal) - 6 requests
      { status: 'pending', urgency: 'normal', daysOffset: 1, serviceCat: 'electrician', worker: null },
      { status: 'pending', urgency: 'normal', daysOffset: 0, serviceCat: 'plumber', worker: null },
      { status: 'pending', urgency: 'normal', daysOffset: 2, serviceCat: 'cleaner', worker: null },
      { status: 'pending', urgency: 'normal', daysOffset: 1, serviceCat: 'carpenter', worker: null },
      { status: 'pending', urgency: 'normal', daysOffset: 3, serviceCat: 'painter', worker: null },
      { status: 'pending', urgency: 'normal', daysOffset: 0, serviceCat: 'gardener', worker: null },

      // NEW PENDING EMERGENCY - 2 requests
      { status: 'pending', urgency: 'emergency', daysOffset: 0, serviceCat: 'electrician', worker: null },
      { status: 'pending', urgency: 'emergency', daysOffset: 0, serviceCat: 'plumber', worker: null },

      // ASSIGNED - 4 requests
      { status: 'assigned', urgency: 'normal', daysOffset: 1, serviceCat: 'electrician', worker: workerRecords[0] },
      { status: 'assigned', urgency: 'normal', daysOffset: 1, serviceCat: 'plumber', worker: workerRecords[1] },
      { status: 'assigned', urgency: 'emergency', daysOffset: 0, serviceCat: 'electrician', worker: workerRecords[4] },
      { status: 'assigned', urgency: 'normal', daysOffset: 2, serviceCat: 'cleaner', worker: workerRecords[3] },

      // IN PROGRESS - 8 requests
      { status: 'in_progress', urgency: 'normal', daysOffset: 0, serviceCat: 'plumber', worker: workerRecords[5] },
      { status: 'in_progress', urgency: 'emergency', daysOffset: 0, serviceCat: 'electrician', worker: workerRecords[7] },
      { status: 'in_progress', urgency: 'normal', daysOffset: 0, serviceCat: 'carpenter', worker: workerRecords[2] },
      { status: 'in_progress', urgency: 'normal', daysOffset: 0, serviceCat: 'cleaner', worker: workerRecords[9] },
      { status: 'in_progress', urgency: 'normal', daysOffset: 0, serviceCat: 'painter', worker: workerRecords[6] },
      { status: 'in_progress', urgency: 'normal', daysOffset: 0, serviceCat: 'plumber', worker: workerRecords[10] },
      { status: 'in_progress', urgency: 'normal', daysOffset: 0, serviceCat: 'gardener', worker: workerRecords[12] },
      { status: 'in_progress', urgency: 'normal', daysOffset: 0, serviceCat: 'carpenter', worker: workerRecords[8] },

      // COMPLETED - 6 requests
      { status: 'completed', urgency: 'normal', daysOffset: -1, serviceCat: 'electrician', worker: workerRecords[14] },
      { status: 'completed', urgency: 'normal', daysOffset: -2, serviceCat: 'plumber', worker: workerRecords[15] },
      { status: 'completed', urgency: 'normal', daysOffset: -3, serviceCat: 'cleaner', worker: workerRecords[16] },
      { status: 'completed', urgency: 'normal', daysOffset: -1, serviceCat: 'painter', worker: workerRecords[11] },
      { status: 'completed', urgency: 'normal', daysOffset: -2, serviceCat: 'gardener', worker: workerRecords[17] },
      { status: 'completed', urgency: 'normal', daysOffset: -4, serviceCat: 'carpenter', worker: workerRecords[13] }
    ];

    const completedBookings = [];
    let bIdx = 0;
    for (const item of bookingTemplates) {
      bIdx++;
      const cust = customerRecords[bIdx % customerRecords.length];
      
      // Match service to category
      let matchingServices = services.filter(s => s.category.toLowerCase().includes(item.serviceCat));
      if (matchingServices.length === 0) matchingServices = services;
      const srv = matchingServices[bIdx % matchingServices.length];

      const bookingId = crypto.randomUUID();
      const requestNum = `REQ-${10000 + bIdx * 347}`;
      const bookingDate = formatDate(item.daysOffset);
      const timeSlot = TIME_SLOTS[bIdx % TIME_SLOTS.length];
      const addressLabel = cust.location;
      const addressObj = {
        line1: cust.location,
        city: cust.location.includes("Mohali") ? "Mohali" : cust.location.includes("Panchkula") ? "Panchkula" : "Chandigarh",
        state: cust.location.includes("Panchkula") ? "Haryana" : "Punjab",
        postalCode: "160017",
        country: "India"
      };
      const totalAmount = (srv.base_price || 350) + (item.urgency === 'emergency' ? 150 : 0);

      await sql`
        INSERT INTO bookings (
          id, user_id, worker_id, company_id, service_id, request_number, 
          urgency, address_label, booking_date, time_slot, address, status, total_amount
        )
        VALUES (
          ${bookingId},
          ${cust.id},
          ${item.worker ? item.worker.id : null},
          ${companyId},
          ${srv.id},
          ${requestNum},
          ${item.urgency},
          ${addressLabel},
          ${bookingDate},
          ${timeSlot},
          ${addressObj}::jsonb,
          ${item.status},
          ${totalAmount}
        )
      `;

      if (item.status === 'completed' && item.worker) {
        completedBookings.push({
          bookingId,
          customerId: cust.id,
          profileId: item.worker.profileId,
          customerName: cust.name
        });
      }
    }

    // 7. CREATE GENUINE REVIEWS FOR COMPLETED BOOKINGS
    console.log("Adding genuine customer reviews for completed jobs...");
    const comments = [
      "Extremely polite and arrived right on schedule. Solved the issue with great care!",
      "Top notch work! Very clean and efficient service, highly recommend.",
      "Thorough work done without any hassle. Will definitely book again.",
      "Courteous professional, had all necessary tools and completed job swiftly.",
      "Fair pricing and excellent work quality. Very satisfied!",
      "Superb experience! Explained the problem and fixed it permanently."
    ];

    for (let i = 0; i < completedBookings.length; i++) {
      const cb = completedBookings[i];
      const comment = comments[i % comments.length];
      await sql`
        INSERT INTO reviews (id, user_id, worker_profile_id, booking_id, rating, comment)
        VALUES (
          ${crypto.randomUUID()},
          ${cb.customerId},
          ${cb.profileId},
          ${cb.bookingId},
          5,
          ${comment}
        )
        ON CONFLICT DO NOTHING
      `;
    }

    console.log(`✅ Successfully seeded meaningful data for company: ${company.name}!`);
    console.log(`   - Customers: ${customerRecords.length} realistic profiles`);
    console.log(`   - Workers: ${workerRecords.length} genuine technicians across trades`);
    console.log(`   - Bookings: ${bookingTemplates.length} varied service requests`);
    console.log(`   - Reviews: ${completedBookings.length} completed job reviews`);
  }
}

seed().catch(console.error);
