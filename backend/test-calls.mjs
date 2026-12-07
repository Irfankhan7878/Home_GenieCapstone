import assert from "node:assert";

const BASE_URL = "http://127.0.0.1:8787/api/v1";

async function testCallsApi() {
  console.log("Testing /api/v1/calls/signal and /api/v1/calls/signals...");

  // 1. Send signal from User to Worker
  const sendRes = await fetch(`${BASE_URL}/calls/signal`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fromUserId: "user_test_123",
      toUserId: "worker_test_456",
      callId: "call_test_789",
      type: "call-invite",
      payload: { test: true },
      callerName: "Test User",
      callerAvatar: "https://example.com/avatar.jpg",
      callerRole: "Customer"
    })
  });

  const sendData = await sendRes.json();
  console.log("Send signal response:", sendData);
  assert(sendRes.status === 200, "POST /calls/signal returns 200");
  assert(sendData.success === true, "POST /calls/signal returns success: true");

  // 2. Fetch pending signals for Worker
  const getRes = await fetch(`${BASE_URL}/calls/signals?userId=worker_test_456`);
  const getData = await getRes.json();
  console.log("Get signals response:", getData);
  assert(getRes.status === 200, "GET /calls/signals returns 200");
  assert(getData.success === true, "GET /calls/signals returns success: true");
  assert(Array.isArray(getData.data), "GET /calls/signals returns an array of signals");
  assert(getData.data.length >= 1, "Signal was retrieved for worker_test_456");
  assert(getData.data[0].fromUserId === "user_test_123", "Signal matches fromUserId");
  assert(getData.data[0].type === "call-invite", "Signal matches type");

  // 3. Second fetch should now be empty because signal was delivered
  const getRes2 = await fetch(`${BASE_URL}/calls/signals?userId=worker_test_456`);
  const getData2 = await getRes2.json();
  console.log("Get signals response 2 (should be empty):", getData2);
  assert(getData2.data.length === 0, "Signal was removed after delivery");

  console.log("All /api/v1/calls tests passed successfully!");
}

testCallsApi().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
