import dotenv from "dotenv";
dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

// Integration test for the complete Company backend module with Automated Fair Dispatch
const BASE_URL = "http://localhost:8787";

const timestamp = Date.now();
const companyUser = {
  name: `ABC Cooperative Admin ${timestamp}`,
  email: `company.${timestamp}@karmika.org`,
  phoneNumber: `98${String(timestamp).slice(-8)}`,
  password: "CompanyPassword123!",
};

let companyToken = "";
let companyUserId = "";

// Helper for HTTP requests
async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const json = await response.json();
  return { status: response.status, data: json };
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`  ✓ ${message}`);
  }
}

async function runTests() {
  console.log("========================================================");
  console.log(" 🏢 COMPANY ROLE & FAIR WORKER DISPATCH SUITE");
  console.log("========================================================\n");

  // Step 1: Signup company
  console.log("Step 1: Authenticating & Onboarding Company");
  const signupRes = await request("/api/v1/auth/signup", {
    method: "POST",
    body: companyUser,
  });
  assert(signupRes.status === 201, "Company account signed up successfully");

  const loginRes = await request("/api/v1/auth/login", {
    method: "POST",
    body: {
      identifier: companyUser.email,
      password: companyUser.password,
    },
  });
  assert(loginRes.status === 200, "Company logged in");
  companyToken = loginRes.data.data.token;
  companyUserId = loginRes.data.data.user.id;

  // Onboard as company
  const onboardRes = await request("/api/v1/onboarding", {
    method: "POST",
    token: companyToken,
    body: {
      role: "company",
      organizationName: "ABC Skilled Workers Cooperative",
      organizationType: "cooperative",
      companyDescription: "Empowering skilled tradespersons with fair job allocation.",
      website: "https://abc-coop.org",
      businessEmail: companyUser.email,
      businessPhone: companyUser.phoneNumber,
      representative: {
        name: "Suresh Sharma",
        designation: "Managing Director",
      },
      locations: [
        {
          label: "Head Office",
          address: {
            line1: "SCO 104-105, Sector 22-B",
            city: "Chandigarh",
            state: "Punjab",
            postalCode: "160022",
            country: "India",
          },
        },
      ],
    },
  });
  assert(onboardRes.status === 200 || onboardRes.status === 201, `Company onboarding completed with role 'company': ${JSON.stringify(onboardRes.data)}`);

  // Re-login to refresh JWT role payload
  const refreshLogin = await request("/api/v1/auth/login", {
    method: "POST",
    body: {
      identifier: companyUser.email,
      password: companyUser.password,
    },
  });
  companyToken = refreshLogin.data.data.token;

  // Police Approve Company
  const policeCompanies = await request("/api/v1/police/companies", { method: "GET" });
  const compReq = policeCompanies.data?.data?.find(
    (c) => c.companyUserId === companyUserId || c.companyName === "ABC Skilled Workers Cooperative"
  );
  if (compReq) {
    await request(`/api/v1/police/companies/${compReq.id}/approve`, {
      method: "POST",
      body: { remarks: "Auto-approved for test suite" },
    });
  }

  // Step 2: Dashboard Overview
  console.log("\nStep 2: Company Dashboard Overview");
  const dashRes = await request("/api/v1/company/dashboard", {
    method: "GET",
    token: companyToken,
  });
  assert(dashRes.status === 200, `Retrieved company dashboard stats (status=${dashRes.status}): ${JSON.stringify(dashRes.data)}`);
  assert(typeof dashRes.data.data.stats.newRequests === "number", "Stats include newRequests");
  assert(typeof dashRes.data.data.stats.availableWorkers === "number", "Stats include availableWorkers");

  // Step 3: Company Profile & Settings
  console.log("\nStep 3: Company Profile & Settings");
  const profileRes = await request("/api/v1/company/profile", {
    method: "GET",
    token: companyToken,
  });
  assert(profileRes.status === 200, "Retrieved company profile");
  assert(profileRes.data.data.profile.organizationName === "ABC Skilled Workers Cooperative", "Organization name matches");

  const settingsRes = await request("/api/v1/company/settings", {
    method: "GET",
    token: companyToken,
  });
  assert(settingsRes.status === 200, "Retrieved default company settings");
  assert(settingsRes.data.data.autoAssignEnabled === true, "Auto-assign default is enabled");

  // Step 4: Create Two Workers for Fair Allocation Testing
  console.log("\nStep 4: Registering and Enrolling Workers in Cooperative");
  const createWorker = async (name, profession) => {
    const wTimestamp = Date.now() + Math.floor(Math.random() * 1000);
    const userPayload = {
      name,
      email: `worker.${wTimestamp}@karmika.org`,
      phoneNumber: `98${String(wTimestamp).slice(-8)}`,
      password: "WorkerPassword123!",
    };
    await request("/api/v1/auth/signup", { method: "POST", body: userPayload });
    const log = await request("/api/v1/auth/login", {
      method: "POST",
      body: { identifier: userPayload.email, password: userPayload.password },
    });
    const wToken = log.data.data.token;
    const wId = log.data.data.user.id;

    // Worker onboarding
    const wOnboard = await request("/api/v1/onboarding", {
      method: "POST",
      token: wToken,
      body: {
        role: "worker",
        profession,
        dateOfBirth: "1992-05-15",
        gender: "male",
        profile: `Certified professional ${profession} with 5 years experience.`,
        experience: 5,
        serviceRadius: 20,
        profilePictureUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        facePhotoUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        address: {
          line1: "Sector 22",
          city: "Chandigarh",
          state: "Punjab",
          postalCode: "160022",
          country: "India",
        },
      },
    });
    assert(wOnboard.status === 200 || wOnboard.status === 201, `Worker onboarded: ${name}`);

    // Enroll into company
    const enrollRes = await request("/api/v1/company/workers", {
      method: "POST",
      token: companyToken,
      body: { workerUserId: wId },
    });
    assert(enrollRes.status === 201, `Enrolled ${name} (${profession}) into company cooperative`);
    return { id: wId, name, token: wToken };
  };

  const worker1 = await createWorker("Rahul Cleaner", "Cleaning & Sweeping");
  const worker2 = await createWorker("Sita Devi", "Cleaning & Sweeping");

  // List Workers
  const workersList = await request("/api/v1/company/workers", {
    method: "GET",
    token: companyToken,
  });
  assert(workersList.status === 200, "Retrieved enrolled workers list");
  assert(workersList.data.data.length >= 2, "Both workers are listed under the company");

  // Step 5: User Books a Service
  console.log("\nStep 5: Customer Creates Service Request");
  const customerTimestamp = Date.now() + 500;
  const customerUser = {
    name: "Raj Kumar",
    email: `customer.${customerTimestamp}@karmika.org`,
    phoneNumber: `98${String(customerTimestamp).slice(-8)}`,
    password: "CustomerPassword123!",
  };
  await request("/api/v1/auth/signup", { method: "POST", body: customerUser });
  const cLogin = await request("/api/v1/auth/login", {
    method: "POST",
    body: { identifier: customerUser.email, password: customerUser.password },
  });
  let customerToken = cLogin.data.data.token;

  const userOnboardRes = await request("/api/v1/onboarding", {
    method: "POST",
    token: customerToken,
    body: {
      role: "user",
      profilePictureUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      address: {
        line1: "Sector 22, House 102",
        city: "Chandigarh",
        state: "Punjab",
        postalCode: "160022",
        country: "India",
      },
    },
  });
  assert(userOnboardRes.status === 200 || userOnboardRes.status === 201, "Customer completed onboarding successfully");

  // Re-login customer to get token with onboardingCompleted: true
  const cRefresh = await request("/api/v1/auth/login", {
    method: "POST",
    body: { identifier: customerUser.email, password: customerUser.password },
  });
  customerToken = cRefresh.data.data.token;

  // Fetch available services or create one in catalog
  let servRes = await request("/api/v1/user/services", {
    method: "GET",
    token: customerToken,
  });
  let serviceId = servRes.data?.data?.[0]?.id;

  if (!serviceId) {
    // Seed a catalog service directly using neon client
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    const [seeded] = await sql`
      INSERT INTO services (title, category, description, base_price, duration_minutes, is_active)
      VALUES ('Sweeper & Cleaning Service', 'Cleaning & Sweeping', 'Professional floor sweeping and deep house cleaning', 499, 60, true)
      RETURNING id;
    `;
    serviceId = seeded.id;
    console.log(`  ✓ Seeded catalog service: 'Sweeper & Cleaning Service' (${serviceId})`);
  }

  // Step 6: Test Automated Fair Allocation Engine
  console.log("\nStep 6: Automated Fair Allocation & Fairness Rotation Test");
  
  // 6.1 Customer creates Booking 1
  const booking1Res = await request("/api/v1/user/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      serviceId,
      companyId: companyUserId,
      bookingDate: "2026-09-10",
      timeSlot: "04:00 PM - 06:00 PM",
      address: {
        line1: "Sector 22, House 102",
        city: "Chandigarh",
        state: "Punjab",
        postalCode: "160022",
        country: "India",
      },
      notes: "Living room and kitchen sweeping and cleaning needed urgently.",
    },
  });
  assert(booking1Res.status === 201, `Booking 1 created (status=${booking1Res.status}): ${JSON.stringify(booking1Res.data)}`);
  const booking1Id = booking1Res.data.data.id;

  // Company inspects Request 1 with fairness ranking
  const req1Details = await request(`/api/v1/company/requests/${booking1Id}`, {
    method: "GET",
    token: companyToken,
  });
  assert(req1Details.status === 200, "Company retrieved request 1 details with ranked workers");
  const candidates1 = req1Details.data.data.recommendedWorkers;
  assert(candidates1.length >= 2, "Both enrolled sweepers appear in candidate list");
  assert(candidates1[0].isFairChoice === true, "Top ranked candidate has isFairChoice=true");
  const firstAssignedWorkerId = candidates1[0].id;
  const firstAssignedWorkerName = candidates1[0].name;

  // Auto-assign Request 1
  const autoAssign1 = await request(`/api/v1/company/requests/${booking1Id}/auto-assign`, {
    method: "POST",
    token: companyToken,
  });
  assert(autoAssign1.status === 200, `Auto-assigned request 1 to ${autoAssign1.data.data.assignedWorker.name} (Fairness Rank #${autoAssign1.data.data.fairnessDetails.rotationRank})`);
  assert(autoAssign1.data.data.assignedWorker.id === firstAssignedWorkerId, "Correct top candidate selected");

  // 6.2 Customer creates Booking 2
  const booking2Res = await request("/api/v1/user/bookings", {
    method: "POST",
    token: customerToken,
    body: {
      serviceId,
      companyId: companyUserId,
      bookingDate: "2026-09-10",
      timeSlot: "06:00 PM - 08:00 PM",
      address: {
        line1: "Sector 22, House 204",
        city: "Chandigarh",
        state: "Punjab",
        postalCode: "160022",
        country: "India",
      },
      notes: "Another sweeping requirement.",
    },
  });
  assert(booking2Res.status === 201, `Booking 2 created: ${booking2Res.data?.data?.id}`);
  const booking2Id = booking2Res.data.data.id;

  // Inspect Request 2 - verify fairness rotation promoted the OTHER worker to Rank #1!
  const req2Details = await request(`/api/v1/company/requests/${booking2Id}`, {
    method: "GET",
    token: companyToken,
  });
  const candidates2 = req2Details.data.data.recommendedWorkers;
  assert(candidates2[0].id !== firstAssignedWorkerId, `Fairness Rotation SUCCESS: Worker ${candidates2[0].name} rotated to Rank #1 because ${firstAssignedWorkerName} already received a job!`);

  // Auto-assign Request 2
  const autoAssign2 = await request(`/api/v1/company/requests/${booking2Id}/auto-assign`, {
    method: "POST",
    token: companyToken,
  });
  assert(autoAssign2.status === 200, `Auto-assigned request 2 to ${autoAssign2.data.data.assignedWorker.name}`);
  assert(autoAssign2.data.data.assignedWorker.id === candidates2[0].id, "Fair rotation allocated to the second worker");

  // Active services check
  const activeRes = await request("/api/v1/company/active-services", {
    method: "GET",
    token: companyToken,
  });
  assert(activeRes.status === 200, "Active services retrieved");
  assert(activeRes.data.data.length >= 2, "Both bookings are now active services");

  // Step 7: Performance, Earnings, and Notifications
  console.log("\nStep 7: Analytics, Earnings & Notifications");
  const perfRes = await request("/api/v1/company/performance", {
    method: "GET",
    token: companyToken,
  });
  assert(perfRes.status === 200, "Worker performance stats retrieved");

  const earningsRes = await request("/api/v1/company/earnings", {
    method: "GET",
    token: companyToken,
  });
  assert(earningsRes.status === 200, "Earnings ledger retrieved");

  const notifRes = await request("/api/v1/company/notifications", {
    method: "GET",
    token: companyToken,
  });
  assert(notifRes.status === 200, "Notifications retrieved");

  console.log("\n========================================================");
  console.log(" 🎉 ALL COMPANY ROLE TESTS PASSED PERFECTLY!");
  console.log("========================================================\n");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
