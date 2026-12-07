const BASE_URL = "http://127.0.0.1:8787";

async function req(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, options);
  const data = await res.json();
  return { status: res.status, data };
}

async function runTests() {
  console.log("\n========================================================");
  console.log(" 🧪 Running User Role-Based Dashboard Test Suite");
  console.log("========================================================\n");

  const ts = Date.now();

  // ----------------------------------------------------
  // Setup: Create and Onboard Normal User
  // ----------------------------------------------------
  console.log("Setup: Registering and onboarding Normal User...");
  const userEmail = `user_dash_${ts}@example.com`;
  await req("/api/v1/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Dashboard Customer",
      email: userEmail,
      phoneNumber: "9876500001",
      password: "Password123",
    }),
  });

  const userLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: userEmail, password: "Password123" }),
  });
  let userToken = userLogin.data.data.token;

  await req("/api/v1/onboarding", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      role: "user",
      address: {
        line1: "Flat 101, Green Heights",
        city: "Delhi",
        state: "Delhi",
        postalCode: "110001",
        country: "India",
      },
      profilePicture: "https://example.com/profiles/customer.jpg",
    }),
  });

  // Re-login to get updated JWT with role='user' and onboardingCompleted=true
  const userFreshLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: userEmail, password: "Password123" }),
  });
  userToken = userFreshLogin.data.data.token;
  const normalUserId = userFreshLogin.data.data.user.id;
  console.log("✅ Setup: Normal user onboarded and fresh token acquired");

  // ----------------------------------------------------
  // Setup: Create and Onboard Worker
  // ----------------------------------------------------
  console.log("Setup: Registering and onboarding Worker...");
  const workerEmail = `worker_dash_${ts}@example.com`;
  await req("/api/v1/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Satish Sharma",
      email: workerEmail,
      phoneNumber: "9876500002",
      password: "Password123",
    }),
  });

  const workerLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: workerEmail, password: "Password123" }),
  });
  let workerToken = workerLogin.data.data.token;

  const workerOnboard = await req("/api/v1/onboarding", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${workerToken}`,
    },
    body: JSON.stringify({
      role: "worker",
      profession: "electrician",
      dateOfBirth: "1992-08-14",
      gender: "male",
      profile: "Master electrician with 10 years experience in residential wiring.",
      experience: 10,
      serviceRadius: 25,
      address: {
        line1: "Sector 22",
        city: "Delhi",
        state: "Delhi",
        postalCode: "110077",
        country: "India",
      },
      profilePicture: "https://example.com/profiles/satish.jpg",
    }),
  });
  const workerProfileId = workerOnboard.data.data.profile.id;
  const workerUserId = workerOnboard.data.data.profile.userId;

  // Re-login worker to get role='worker' token
  const workerFreshLogin = await req("/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: workerEmail, password: "Password123" }),
  });
  workerToken = workerFreshLogin.data.data.token;
  console.log("✅ Setup: Worker onboarded with profile ID:", workerProfileId);

  // ----------------------------------------------------
  // Test 1: Role Guard Security Enforcement
  // ----------------------------------------------------
  console.log("\nTest 1: Role Guard Security Enforcement...");
  // Unauthenticated access
  const unauthRes = await req("/api/v1/user/profile");
  if (unauthRes.status !== 401) {
    throw new Error(`Expected 401, got: ${unauthRes.status}`);
  }
  // Worker trying to access /api/v1/user/*
  const workerForbidden = await req("/api/v1/user/profile", {
    headers: { Authorization: `Bearer ${workerToken}` },
  });
  if (workerForbidden.status !== 403) {
    throw new Error(`Expected 403 Forbidden for worker, got: ${workerForbidden.status}`);
  }
  console.log("✅ Passed: Unauthenticated blocked (401) and Worker blocked from User routes (403)");

  // ----------------------------------------------------
  // Test 2: Profile Management (GET & PUT)
  // ----------------------------------------------------
  console.log("\nTest 2: Profile Management...");
  const profileGet = await req("/api/v1/user/profile", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (profileGet.status !== 200 || !profileGet.data.data.profile) {
    throw new Error(`Get profile failed: ${JSON.stringify(profileGet.data)}`);
  }

  const profileUpdate = await req("/api/v1/user/profile", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      name: "Dashboard Customer Updated",
      phoneNumber: "9876599999",
      address: {
        line1: "Flat 202, Blue Heights",
        city: "Delhi",
        state: "Delhi",
        postalCode: "110001",
        country: "India",
      },
    }),
  });
  if (profileUpdate.status !== 200 || profileUpdate.data.data.user.name !== "Dashboard Customer Updated") {
    throw new Error(`Profile update failed: ${JSON.stringify(profileUpdate.data)}`);
  }
  console.log("✅ Passed: User profile retrieved and updated successfully");

  // ----------------------------------------------------
  // Test 3: Browse Services & Search Workers
  // ----------------------------------------------------
  console.log("\nTest 3: Browse Services & Search Workers...");
  const servicesList = await req("/api/v1/user/services", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (servicesList.status !== 200 || servicesList.data.data.length === 0) {
    throw new Error(`Services list empty: ${JSON.stringify(servicesList.data)}`);
  }
  const firstService = servicesList.data.data[0];
  console.log(`   Found ${servicesList.data.data.length} services. First: '${firstService.title}' (₹${firstService.basePrice})`);

  const workerSearch = await req("/api/v1/user/workers/search?profession=electrician", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (workerSearch.status !== 200 || workerSearch.data.data.length === 0) {
    throw new Error(`Worker search failed: ${JSON.stringify(workerSearch.data)}`);
  }

  const singleWorker = await req(`/api/v1/user/workers/${workerProfileId}`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (singleWorker.status !== 200 || singleWorker.data.data.name !== "Satish Sharma") {
    throw new Error(`Get worker by ID failed: ${JSON.stringify(singleWorker.data)}`);
  }
  console.log("✅ Passed: Browse services, search workers, and single worker profile working");

  // ----------------------------------------------------
  // Test 4: Bookings (Create, List, Cancel)
  // ----------------------------------------------------
  console.log("\nTest 4: Service Booking Workflow...");
  const bookingRes = await req("/api/v1/user/bookings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      serviceId: firstService.id,
      workerId: workerUserId,
      bookingDate: "2026-09-10",
      timeSlot: "11:00 AM - 01:00 PM",
      address: {
        line1: "Flat 202, Blue Heights",
        city: "Delhi",
        state: "Delhi",
        postalCode: "110001",
        country: "India",
      },
      notes: "Please bring replacement switchboards.",
    }),
  });
  if (bookingRes.status !== 201) {
    throw new Error(`Booking creation failed: ${JSON.stringify(bookingRes.data)}`);
  }
  const bookingId = bookingRes.data.data.id;
  console.log("   Created Booking ID:", bookingId);

  const bookingsList = await req("/api/v1/user/bookings", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (bookingsList.status !== 200 || bookingsList.data.data.length === 0) {
    throw new Error(`Bookings list failed: ${JSON.stringify(bookingsList.data)}`);
  }

  const cancelRes = await req(`/api/v1/user/bookings/${bookingId}/cancel`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      cancellationReason: "Change of plans, will rebook tomorrow.",
    }),
  });
  if (cancelRes.status !== 200 || cancelRes.data.data.status !== "cancelled") {
    throw new Error(`Booking cancellation failed: ${JSON.stringify(cancelRes.data)}`);
  }
  console.log("✅ Passed: Booking created, listed, and cancelled cleanly");

  // Create a second booking for payment & review testing
  const booking2Res = await req("/api/v1/user/bookings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      serviceId: firstService.id,
      workerId: workerUserId,
      bookingDate: "2026-09-12",
      timeSlot: "02:00 PM - 04:00 PM",
      address: {
        line1: "Flat 202, Blue Heights",
        city: "Delhi",
        state: "Delhi",
        postalCode: "110001",
        country: "India",
      },
    }),
  });
  const booking2Id = booking2Res.data.data.id;

  // ----------------------------------------------------
  // Test 5: Saved Workers (Favorites)
  // ----------------------------------------------------
  console.log("\nTest 5: Saved Workers (Favorites)...");
  const saveRes = await req(`/api/v1/user/saved-workers/${workerProfileId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (saveRes.status !== 201) {
    throw new Error(`Save worker failed: ${JSON.stringify(saveRes.data)}`);
  }

  const savedList = await req("/api/v1/user/saved-workers", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (savedList.status !== 200 || savedList.data.data.length === 0) {
    throw new Error(`Saved list empty: ${JSON.stringify(savedList.data)}`);
  }

  const removeSave = await req(`/api/v1/user/saved-workers/${workerProfileId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (removeSave.status !== 200) {
    throw new Error(`Remove saved worker failed: ${JSON.stringify(removeSave.data)}`);
  }
  console.log("✅ Passed: Save, list, and remove favorite workers verified");

  // ----------------------------------------------------
  // Test 6: In-App Messaging
  // ----------------------------------------------------
  console.log("\nTest 6: In-App Messaging...");
  const sendMsg = await req("/api/v1/user/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      receiverId: workerUserId,
      bookingId: booking2Id,
      content: "Hello Satish, what tools will you need for the repair?",
    }),
  });
  if (sendMsg.status !== 201) {
    throw new Error(`Send message failed: ${JSON.stringify(sendMsg.data)}`);
  }

  const conversations = await req("/api/v1/user/messages/conversations", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (conversations.status !== 200 || conversations.data.data.length === 0) {
    throw new Error(`Conversations empty: ${JSON.stringify(conversations.data)}`);
  }

  const chatHistory = await req(`/api/v1/user/messages/${workerUserId}`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (chatHistory.status !== 200 || chatHistory.data.data.length === 0) {
    throw new Error(`Message history empty: ${JSON.stringify(chatHistory.data)}`);
  }
  console.log("✅ Passed: Messaging, conversation threads, and chat history working");

  // ----------------------------------------------------
  // Test 7: Payments & Billing
  // ----------------------------------------------------
  console.log("\nTest 7: Payments & Billing...");
  const payRes = await req("/api/v1/user/payments", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      bookingId: booking2Id,
      paymentMethod: "upi",
    }),
  });
  if (payRes.status !== 201 || payRes.data.data.status !== "successful") {
    throw new Error(`Payment failed: ${JSON.stringify(payRes.data)}`);
  }

  const paymentsList = await req("/api/v1/user/payments", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (paymentsList.status !== 200 || paymentsList.data.data.length === 0) {
    throw new Error(`Payments list empty: ${JSON.stringify(paymentsList.data)}`);
  }
  console.log("✅ Passed: Payment recorded and invoice retrieved");

  // ----------------------------------------------------
  // Test 8: Reviews & Ratings
  // ----------------------------------------------------
  console.log("\nTest 8: Reviews & Ratings...");
  const reviewRes = await req("/api/v1/user/reviews", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      bookingId: booking2Id,
      rating: 5,
      comment: "Punctual, polite, and resolved our wiring problem in under an hour!",
    }),
  });
  if (reviewRes.status !== 201) {
    throw new Error(`Review failed: ${JSON.stringify(reviewRes.data)}`);
  }

  const myReviews = await req("/api/v1/user/reviews", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (myReviews.status !== 200 || myReviews.data.data.length === 0) {
    throw new Error(`My reviews empty: ${JSON.stringify(myReviews.data)}`);
  }
  console.log("✅ Passed: Review submitted and verified in user reviews list");

  // ----------------------------------------------------
  // Test 9: Settings (Preferences)
  // ----------------------------------------------------
  console.log("\nTest 9: User Settings...");
  const settingsGet = await req("/api/v1/user/settings", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (settingsGet.status !== 200) {
    throw new Error(`Get settings failed: ${JSON.stringify(settingsGet.data)}`);
  }

  const settingsUpdate = await req("/api/v1/user/settings", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      smsNotifications: false,
      theme: "dark",
      preferredLanguage: "hi",
    }),
  });
  if (settingsUpdate.status !== 200 || settingsUpdate.data.data.theme !== "dark") {
    throw new Error(`Settings update failed: ${JSON.stringify(settingsUpdate.data)}`);
  }
  console.log("✅ Passed: User settings retrieved and updated");

  // ----------------------------------------------------
  // Test 10: Help & Support (FAQs & Tickets)
  // ----------------------------------------------------
  console.log("\nTest 10: Help & Support...");
  const faqs = await req("/api/v1/user/support/faqs", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (faqs.status !== 200 || faqs.data.data.length === 0) {
    throw new Error(`FAQs failed: ${JSON.stringify(faqs.data)}`);
  }

  const ticketRes = await req("/api/v1/user/support/tickets", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      subject: "Query regarding cooperative insurance coverage",
      category: "general",
      message: "Does the service warranty cover faulty third-party spare parts?",
      priority: "medium",
    }),
  });
  if (ticketRes.status !== 201) {
    throw new Error(`Support ticket failed: ${JSON.stringify(ticketRes.data)}`);
  }

  const ticketsList = await req("/api/v1/user/support/tickets", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (ticketsList.status !== 200 || ticketsList.data.data.length === 0) {
    throw new Error(`Tickets list failed: ${JSON.stringify(ticketsList.data)}`);
  }
  console.log("✅ Passed: FAQs retrieved and support ticket created and listed");

  // ----------------------------------------------------
  // Test 11: In-App Notifications
  // ----------------------------------------------------
  console.log("\nTest 11: Notifications Feed & Read Status...");
  const notifsList = await req("/api/v1/user/notifications", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (notifsList.status !== 200 || notifsList.data.data.length === 0) {
    throw new Error(`Notifications list failed: ${JSON.stringify(notifsList.data)}`);
  }

  const unread = await req("/api/v1/user/notifications/unread-count", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (unread.status !== 200 || typeof unread.data.data.unreadCount !== "number") {
    throw new Error(`Unread count failed: ${JSON.stringify(unread.data)}`);
  }

  const readAll = await req("/api/v1/user/notifications/read-all", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (readAll.status !== 200) {
    throw new Error(`Read all failed: ${JSON.stringify(readAll.data)}`);
  }

  const unreadAfter = await req("/api/v1/user/notifications/unread-count", {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  if (unreadAfter.data.data.unreadCount !== 0) {
    throw new Error(`Expected 0 unread notifications, got: ${unreadAfter.data.data.unreadCount}`);
  }
  console.log("✅ Passed: Notifications feed, unread counter, and mark-all-read working");

  console.log("\n========================================================");
  console.log(" 🎉 ALL 11 USER DASHBOARD TESTS PASSED WITH 100% SUCCESS!");
  console.log("========================================================\n");
}

runTests().catch((err) => {
  console.error("\n❌ TEST FAILED:", err.message);
  process.exit(1);
});
