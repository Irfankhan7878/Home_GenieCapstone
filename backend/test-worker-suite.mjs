// Automated integration test for the entire Worker backend suite (21 features)
const BASE_URL = "http://localhost:8787";

const timestamp = Date.now();
const workerUser = {
  name: `Ramesh Kumar ${timestamp}`,
  email: `ramesh.kumar.${timestamp}@example.com`,
  phoneNumber: `98${String(timestamp).slice(-8)}`,
  password: "WorkerPassword123!",
};

let authToken = "";
let workerUserId = "";
let testServiceId = "";
let testJobId = "";
let testDocId = "";

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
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
  console.log(" 🛠️  WORKER SUITE END-TO-END INTEGRATION TEST");
  console.log("========================================================\n");

  // Step 0: Signup & Login
  console.log("Step 0: Authentication & Role Setup");
  const signupRes = await request("/api/v1/auth/signup", {
    method: "POST",
    body: workerUser,
  });
  assert(signupRes.status === 201, "Worker signed up successfully");

  const loginRes = await request("/api/v1/auth/login", {
    method: "POST",
    body: {
      identifier: workerUser.email,
      password: workerUser.password,
    },
  });
  assert(loginRes.status === 200, "Worker logged in and token received");
  authToken = loginRes.data.data.token;
  workerUserId = loginRes.data.data.user.id;

  // Onboard as role 'worker'
  const onboardingRes = await request("/api/v1/onboarding", {
    method: "POST",
    body: {
      role: "worker",
      profession: "Electrician",
      dateOfBirth: "1990-05-15",
      gender: "male",
      profile: "Certified master electrician with over 8 years experience in residential wiring and installations.",
      experience: 8,
      serviceRadius: 20,
      address: {
        line1: "124 Shivaji Nagar",
        city: "Pune",
        state: "Maharashtra",
        postalCode: "411005",
        country: "India",
      },
    },
  });
  if (onboardingRes.status !== 201 && onboardingRes.status !== 200) {
    console.error("Onboarding error:", onboardingRes.status, JSON.stringify(onboardingRes.data));
  }
  assert(onboardingRes.status === 201 || onboardingRes.status === 200, "Worker onboarding completed with role=worker");

  // Re-login to get updated JWT with role: "worker"
  const reLoginRes = await request("/api/v1/auth/login", {
    method: "POST",
    body: {
      identifier: workerUser.email,
      password: workerUser.password,
    },
  });
  authToken = reLoginRes.data.data.token;
  assert(reLoginRes.data.data.user.role === "worker", "Re-login verified role is worker");

  // 1. Dashboard
  console.log("\nTesting 1. /worker/dashboard");
  const dashRes = await request("/api/v1/worker/dashboard");
  assert(dashRes.status === 200, "GET /worker/dashboard returns 200");
  assert(dashRes.data.data.worker.profession.toLowerCase() === "electrician", "Dashboard reflects profession");
  assert("availability" in dashRes.data.data, "Dashboard includes real-time availability");
  assert("stats" in dashRes.data.data, "Dashboard includes job stats");

  // 2. Profile & 3. Edit Profile
  console.log("\nTesting 2. /worker/profile & 3. /worker/profile/edit");
  const profRes = await request("/api/v1/worker/profile");
  assert(profRes.status === 200, "GET /worker/profile returns 200");

  const editProfRes = await request("/api/v1/worker/profile/edit", {
    method: "PUT",
    body: {
      experience: 9,
      profile: "Certified master electrician with 9 years of field experience.",
    },
  });
  assert(editProfRes.status === 200, "PUT /worker/profile/edit returns 200");
  assert(editProfRes.data.data.profile.experience === 9, "Profile experience updated to 9");

  // 4. Services Offered & 5. Service Details
  console.log("\nTesting 4. /worker/services & 5. /worker/service-details/:id");
  const addServiceRes = await request("/api/v1/worker/services", {
    method: "POST",
    body: {
      title: "Inverter & UPS Setup",
      category: "electrician",
      description: "Complete wiring, battery setup, and inverter load balancing.",
      hourlyRate: 350,
      durationMinutes: 90,
      isActive: true,
    },
  });
  assert(addServiceRes.status === 201, "POST /worker/services added service offering");
  testServiceId = addServiceRes.data.data.id;

  const servicesRes = await request("/api/v1/worker/services");
  assert(servicesRes.status === 200 && servicesRes.data.data.length > 0, "GET /worker/services lists services");

  const serviceDetailsRes = await request(`/api/v1/worker/service-details/${testServiceId}`);
  assert(serviceDetailsRes.status === 200, "GET /worker/service-details/:id returns details");

  const updateServiceRes = await request(`/api/v1/worker/services/${testServiceId}`, {
    method: "PUT",
    body: { hourlyRate: 380 },
  });
  assert(updateServiceRes.status === 200 && updateServiceRes.data.data.hourlyRate === 380, "PUT /worker/services/:id updated rate");

  // 6. Available Jobs & 7. My Assigned Jobs & 8. Job Details
  console.log("\nTesting 6. /worker/jobs, 7. /worker/my-jobs, 8. /worker/job-details/:id");
  const jobsRes = await request("/api/v1/worker/jobs");
  assert(jobsRes.status === 200, "GET /worker/jobs returns available opportunities list");

  if (jobsRes.data.data.length > 0) {
    testJobId = jobsRes.data.data[0].id;
    console.log(`  Accepting sample job: ${testJobId}`);
    const acceptRes = await request(`/api/v1/worker/jobs/${testJobId}/accept`, { method: "POST" });
    assert(acceptRes.status === 200, `POST /worker/jobs/:id/accept assigned job`);

    const myJobsRes = await request("/api/v1/worker/my-jobs");
    assert(myJobsRes.status === 200 && myJobsRes.data.data.length > 0, "GET /worker/my-jobs shows assigned job");

    const jobDetailsRes = await request(`/api/v1/worker/job-details/${testJobId}`);
    assert(jobDetailsRes.status === 200, "GET /worker/job-details/:id returned job info");

    const statusUpdateRes = await request(`/api/v1/worker/jobs/${testJobId}/status`, {
      method: "PATCH",
      body: { status: "completed" },
    });
    assert(statusUpdateRes.status === 200, "PATCH /worker/jobs/:id/status marked job completed");
  } else {
    console.log("  (No open bookings in DB to accept; skipping accept step)");
  }

  // 9. Availability
  console.log("\nTesting 9. /worker/availability");
  const availRes = await request("/api/v1/worker/availability");
  assert(availRes.status === 200, "GET /worker/availability returns availability rules");
  assert("shiftStart" in availRes.data.data, "Shift timings present (default 10:00 - 22:00)");

  const updateAvailRes = await request("/api/v1/worker/availability", {
    method: "PUT",
    body: {
      isAvailableManual: true,
      autoShiftEnabled: true,
      shiftStart: "09:00",
      shiftEnd: "21:00",
    },
  });
  assert(updateAvailRes.status === 200 && updateAvailRes.data.data.shiftStart === "09:00", "PUT /worker/availability updated shift to 09:00");

  // 10. Work Schedule
  console.log("\nTesting 10. /worker/schedule");
  const schedRes = await request("/api/v1/worker/schedule");
  assert(schedRes.status === 200, "GET /worker/schedule returns calendar schedule");

  // 11. Earnings & 12. Payment History
  console.log("\nTesting 11. /worker/earnings & 12. /worker/payment-history");
  const earnRes = await request("/api/v1/worker/earnings");
  assert(earnRes.status === 200, "GET /worker/earnings returns earnings breakdown");

  const payHistRes = await request("/api/v1/worker/payment-history");
  assert(payHistRes.status === 200, "GET /worker/payment-history returns payment logs");

  // 13. Withdraw Earnings
  console.log("\nTesting 13. /worker/withdraw");
  const withdrawRes = await request("/api/v1/worker/withdraw");
  assert(withdrawRes.status === 200, "GET /worker/withdraw returns withdrawal overview");

  // 14. Messages
  console.log("\nTesting 14. /worker/messages");
  const convRes = await request("/api/v1/worker/messages");
  assert(convRes.status === 200, "GET /worker/messages returns conversations");

  // 15. Notifications
  console.log("\nTesting 15. /worker/notifications");
  const notifRes = await request("/api/v1/worker/notifications");
  assert(notifRes.status === 200, "GET /worker/notifications returns list");

  const readAllRes = await request("/api/v1/worker/notifications/read-all", { method: "PATCH" });
  assert(readAllRes.status === 200, "PATCH /worker/notifications/read-all works");

  // 16. Reviews & Ratings
  console.log("\nTesting 16. /worker/reviews");
  const reviewsRes = await request("/api/v1/worker/reviews");
  assert(reviewsRes.status === 200, "GET /worker/reviews returns review stats and list");

  // 17. Performance
  console.log("\nTesting 17. /worker/performance");
  const perfRes = await request("/api/v1/worker/performance");
  assert(perfRes.status === 200, "GET /worker/performance returns analytics");
  assert("acceptanceRate" in perfRes.data.data, "Performance includes acceptance rate");
  assert("completionRate" in perfRes.data.data, "Performance includes completion rate");
  assert("averageRating" in perfRes.data.data, "Performance includes average rating");

  // 18. Verification & 19. Documents
  console.log("\nTesting 18. /worker/verification & 19. /worker/documents");
  const verifRes = await request("/api/v1/worker/verification");
  assert(verifRes.status === 200, "GET /worker/verification returns status");

  const addDocRes = await request("/api/v1/worker/documents", {
    method: "POST",
    body: {
      documentType: "aadhaar",
      documentNumber: "ABCD12345678",
      fileName: "aadhaar_card.pdf",
      fileUrl: "https://storage.example.com/docs/aadhaar.pdf",
    },
  });
  assert(addDocRes.status === 201, "POST /worker/documents uploaded document");
  testDocId = addDocRes.data.data.id;

  const docsListRes = await request("/api/v1/worker/documents");
  assert(docsListRes.status === 200 && docsListRes.data.data.length > 0, "GET /worker/documents lists documents");

  const submitVerifRes = await request("/api/v1/worker/verification/submit", {
    method: "POST",
    body: { notes: "Aadhaar card uploaded for KYC verification." },
  });
  assert(submitVerifRes.status === 200, "POST /worker/verification/submit submitted for review");

  // 20. Settings
  console.log("\nTesting 20. /worker/settings");
  const settingsRes = await request("/api/v1/worker/settings");
  assert(settingsRes.status === 200, "GET /worker/settings returns worker preferences");

  const updateSettingsRes = await request("/api/v1/worker/settings", {
    method: "PATCH",
    body: {
      autoAcceptJobs: true,
      maxRadiusKm: 25,
      preferredLanguage: "en",
    },
  });
  assert(updateSettingsRes.status === 200 && updateSettingsRes.data.data.autoAcceptJobs === true, "PATCH /worker/settings updated preferences");

  // 21. Help & Support
  console.log("\nTesting 21. /worker/help-support");
  const supportRes = await request("/api/v1/worker/help-support");
  assert(supportRes.status === 200, "GET /worker/help-support returns FAQs and tickets");

  const faqsRes = await request("/api/v1/worker/help-support/faqs");
  assert(faqsRes.status === 200 && faqsRes.data.data.length > 0, "GET /worker/help-support/faqs returns worker FAQs");

  const createTicketRes = await request("/api/v1/worker/help-support/tickets", {
    method: "POST",
    body: {
      subject: "Query regarding weekly payout schedule",
      category: "Payouts & Earnings",
      message: "Can I receive payouts on Saturday instead of Monday?",
      priority: "low",
    },
  });
  assert(createTicketRes.status === 201, "POST /worker/help-support/tickets created support ticket");

  console.log("\n========================================================");
  console.log(" 🎉 ALL 21 WORKER SUITE ENDPOINTS TESTED & PASSED!");
  console.log("========================================================\n");
}

runTests().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
