const BASE_URL = "http://127.0.0.1:8787";

async function req(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, options);
  const data = await res.json();
  return { status: res.status, data };
}

async function runTests() {
  console.log("\n========================================================");
  console.log(" 🧪 Running Comprehensive Onboarding & Auth Test Suite");
  console.log("========================================================\n");

  const timestamp = Date.now();

  // ----------------------------------------------------
  // Test 1: Signup User A (role = null, onboardingCompleted = false)
  // ----------------------------------------------------
  console.log("Test 1: Signup User A (Verifying initial state)...");
  const userAEmail = `user_a_${timestamp}@example.com`;
  const signupA = await req("/api/v1/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Normal User A",
      email: userAEmail,
      phoneNumber: "9876543210",
      password: "Password123",
    }),
  });

  if (signupA.status !== 201) {
    throw new Error(`Signup failed: ${JSON.stringify(signupA.data)}`);
  }
  if (signupA.data.data.user.role !== null) {
    throw new Error(`Expected role to be null, got: ${signupA.data.data.user.role}`);
  }
  if (signupA.data.data.user.onboardingCompleted !== false) {
    throw new Error(`Expected onboardingCompleted to be false, got: ${signupA.data.data.user.onboardingCompleted}`);
  }
  console.log("✅ Passed: User created with role = null and onboardingCompleted = false");

  // ----------------------------------------------------
  // Test 2: Login User A (Verify response includes onboarding status)
  // ----------------------------------------------------
  console.log("\nTest 2: Login User A...");
  const loginA = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: userAEmail,
      password: "Password123",
    }),
  });

  if (loginA.status !== 200) {
    throw new Error(`Login failed: ${JSON.stringify(loginA.data)}`);
  }
  const tokenA = loginA.data.data.token;
  if (loginA.data.data.user.role !== null || loginA.data.data.user.onboardingCompleted !== false) {
    throw new Error(`Login user state mismatch: ${JSON.stringify(loginA.data.data.user)}`);
  }
  console.log("✅ Passed: Login returned valid JWT and onboardingCompleted = false");

  // ----------------------------------------------------
  // Test 3: Check Onboarding Status (Unauthenticated & Authenticated)
  // ----------------------------------------------------
  console.log("\nTest 3: Security check on /api/v1/onboarding/status...");
  const unauthStatus = await req("/api/v1/onboarding/status");
  if (unauthStatus.status !== 401) {
    throw new Error(`Expected 401 for unauthenticated request, got ${unauthStatus.status}`);
  }
  console.log("✅ Passed: Unauthenticated request blocked with 401 Unauthorized");

  const authStatusA = await req("/api/v1/onboarding/status", {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  if (authStatusA.status !== 200 || authStatusA.data.data.onboardingCompleted !== false) {
    throw new Error(`Expected onboardingCompleted = false, got ${JSON.stringify(authStatusA.data)}`);
  }
  console.log("✅ Passed: Authenticated status check returned onboardingCompleted = false");

  // ----------------------------------------------------
  // Test 4: Submit Normal User Onboarding
  // ----------------------------------------------------
  console.log("\nTest 4: Submit Normal User Onboarding...");
  const userOnboardRes = await req("/api/v1/onboarding", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      role: "user",
      address: {
        line1: "123 Main Street",
        line2: "Flat 4B",
        city: "Delhi",
        state: "Delhi",
        postalCode: "110001",
        country: "India",
      },
      profilePicture: "https://example.com/profiles/user-a.jpg",
    }),
  });

  if (userOnboardRes.status !== 201) {
    throw new Error(`User onboarding failed: ${JSON.stringify(userOnboardRes.data)}`);
  }
  if (userOnboardRes.data.data.role !== "user" || userOnboardRes.data.data.onboardingCompleted !== true) {
    throw new Error(`Unexpected user onboarding data: ${JSON.stringify(userOnboardRes.data)}`);
  }
  console.log("✅ Passed: Normal user onboarded with role = 'user' and onboardingCompleted = true");

  // ----------------------------------------------------
  // Test 5: Prevent Duplicate Onboarding
  // ----------------------------------------------------
  console.log("\nTest 5: Prevent Duplicate Onboarding for User A...");
  const duplicateOnboardRes = await req("/api/v1/onboarding", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      role: "user",
      address: {
        line1: "456 Other Street",
        city: "Delhi",
        state: "Delhi",
        postalCode: "110001",
        country: "India",
      },
    }),
  });

  if (duplicateOnboardRes.status !== 409) {
    throw new Error(`Expected 409 Conflict on duplicate onboarding, got ${duplicateOnboardRes.status}`);
  }
  console.log("✅ Passed: Duplicate onboarding blocked with 409 Conflict");

  // ----------------------------------------------------
  // Test 6: Verify User Profile Retrieval
  // ----------------------------------------------------
  console.log("\nTest 6: Retrieve full profile via GET /api/v1/onboarding...");
  const profileRes = await req("/api/v1/onboarding", {
    headers: { Authorization: `Bearer ${tokenA}` },
  });

  if (profileRes.status !== 200) {
    throw new Error(`Failed to get profile: ${JSON.stringify(profileRes.data)}`);
  }
  if (profileRes.data.data.profile.address.city !== "Delhi") {
    throw new Error(`Profile address city mismatch: ${JSON.stringify(profileRes.data)}`);
  }
  console.log("✅ Passed: Full profile retrieved with normalized address details");

  // ----------------------------------------------------
  // Test 7: Worker Signup & Onboarding
  // ----------------------------------------------------
  console.log("\nTest 7: Worker Signup & Onboarding...");
  const workerEmail = `worker_${timestamp}@example.com`;
  await req("/api/v1/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Ramesh Electrician",
      email: workerEmail,
      phoneNumber: "9811122233",
      password: "Password123",
    }),
  });

  const workerLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: workerEmail,
      password: "Password123",
    }),
  });
  const workerToken = workerLogin.data.data.token;

  const workerOnboardRes = await req("/api/v1/onboarding", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${workerToken}`,
    },
    body: JSON.stringify({
      role: "worker",
      profession: "electrician",
      dateOfBirth: "1994-06-15",
      gender: "male",
      profile: "Certified electrician with residential and industrial experience.",
      experience: 8,
      serviceRadius: 20,
      address: {
        line1: "Sector 14",
        city: "Gurgaon",
        state: "Haryana",
        postalCode: "122001",
        country: "India",
      },
      profilePicture: "https://example.com/profiles/worker.jpg",
    }),
  });

  if (workerOnboardRes.status !== 201) {
    throw new Error(`Worker onboarding failed: ${JSON.stringify(workerOnboardRes.data)}`);
  }
  if (workerOnboardRes.data.data.profile.profession !== "electrician" || workerOnboardRes.data.data.profile.experience !== 8) {
    throw new Error(`Worker profile data mismatch: ${JSON.stringify(workerOnboardRes.data)}`);
  }
  console.log("✅ Passed: Worker onboarded with profession, experience, and serviceRadius");

  // ----------------------------------------------------
  // Test 8: Company Signup & Onboarding with Multiple Locations
  // ----------------------------------------------------
  console.log("\nTest 8: Company Signup & Onboarding with Multiple Locations...");
  const companyEmail = `company_${timestamp}@example.com`;
  await req("/api/v1/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Tech Corp Admin",
      email: companyEmail,
      phoneNumber: "9822233344",
      password: "Password123",
    }),
  });

  const companyLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: companyEmail,
      password: "Password123",
    }),
  });
  const companyToken = companyLogin.data.data.token;

  const companyOnboardRes = await req("/api/v1/onboarding", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify({
      role: "company",
      organizationName: "Apex Cooperative Services Ltd",
      companyLogo: "https://example.com/logos/apex.png",
      organizationType: "cooperative",
      companyDescription: "Premier cooperative labor provider across northern India.",
      website: "https://apexcooperative.org",
      businessEmail: "contact@apexcooperative.org",
      businessPhone: "01122334455",
      locations: [
        {
          label: "Head Office",
          address: {
            line1: "Plot 10, Connaught Place",
            city: "New Delhi",
            state: "Delhi",
            postalCode: "110001",
            country: "India",
          },
        },
        {
          label: "Regional Branch - Noida",
          address: {
            line1: "Sector 62",
            city: "Noida",
            state: "Uttar Pradesh",
            postalCode: "201301",
            country: "India",
          },
        },
      ],
      representative: {
        name: "Anand Sharma",
        designation: "Managing Director",
        phone: "9822233344",
        email: "anand.sharma@apexcooperative.org",
      },
    }),
  });

  if (companyOnboardRes.status !== 201) {
    throw new Error(`Company onboarding failed: ${JSON.stringify(companyOnboardRes.data)}`);
  }
  if (companyOnboardRes.data.data.profile.locations.length !== 2) {
    throw new Error(`Expected 2 company locations, got: ${companyOnboardRes.data.data.profile.locations.length}`);
  }
  console.log("✅ Passed: Company onboarded with organization details and 2 locations");

  // ----------------------------------------------------
  // Test 9: Login for Onboarded Company User
  // ----------------------------------------------------
  console.log("\nTest 9: Verify Login for Onboarded Company User returns updated state...");
  const companyLoginAgain = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: companyEmail,
      password: "Password123",
    }),
  });

  if (
    companyLoginAgain.data.data.user.role !== "company" ||
    companyLoginAgain.data.data.user.onboardingCompleted !== true
  ) {
    throw new Error(`Login state expected role='company' and onboardingCompleted=true, got: ${JSON.stringify(companyLoginAgain.data.data.user)}`);
  }
  console.log("✅ Passed: Subsequent logins correctly return role = 'company' and onboardingCompleted = true");

  console.log("\n========================================================");
  console.log(" 🎉 ALL 9 ONBOARDING TESTS PASSED SUCCESSFULLY!");
  console.log("========================================================\n");
}

runTests().catch((err) => {
  console.error("\n❌ TEST SUITE FAILED:", err.message);
  process.exit(1);
});
