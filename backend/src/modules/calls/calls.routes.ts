import { Hono } from "hono";
import { AppEnv } from "../../types/env";
import { successResponse, errorResponse } from "../../utils/response";
import { neon } from "@neondatabase/serverless";

const callsRouter = new Hono<AppEnv>();

interface CallSignal {
  id: string;
  fromUserId: string;
  toUserId: string;
  callId: string;
  type: string;
  payload: any;
  callerName?: string;
  callerAvatar?: string;
  callerRole?: string;
  timestamp: number;
}

// In-memory fallback queue for fast real-time signal relay
const memorySignals: CallSignal[] = [];

function cleanupMemorySignals() {
  const now = Date.now();
  const cutoff = now - 90000; // 90 seconds retention
  for (let i = memorySignals.length - 1; i >= 0; i--) {
    if (memorySignals[i].timestamp < cutoff) {
      memorySignals.splice(i, 1);
    }
  }
}

let tableInitialized = false;
async function ensureTable(dbUrl?: string) {
  if (!dbUrl || tableInitialized) return;
  try {
    const sql = neon(dbUrl);
    await sql`
      CREATE TABLE IF NOT EXISTS call_signals (
        id VARCHAR(100) PRIMARY KEY,
        from_user_id VARCHAR(255) NOT NULL,
        to_user_id VARCHAR(255) NOT NULL,
        call_id VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL,
        payload TEXT NOT NULL,
        caller_name VARCHAR(255),
        caller_avatar TEXT,
        caller_role VARCHAR(100),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    tableInitialized = true;
  } catch {
    // If DB fails, in-memory relay continues
  }
}

// POST /api/v1/calls/signal
callsRouter.post("/signal", async (c) => {
  try {
    const body = await c.req.json();
    const { fromUserId, toUserId, callId, type, payload, callerName, callerAvatar, callerRole } = body;

    if (!fromUserId || !toUserId || !type) {
      return errorResponse(c, "fromUserId, toUserId, and type are required", 400);
    }

    const signalItem: CallSignal = {
      id: "sig_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      fromUserId: String(fromUserId),
      toUserId: String(toUserId),
      callId: String(callId || "call_" + Date.now()),
      type,
      payload,
      callerName: callerName || "User",
      callerAvatar: callerAvatar || "",
      callerRole: callerRole || "",
      timestamp: Date.now()
    };

    cleanupMemorySignals();
    memorySignals.push(signalItem);

    if (c.env.DATABASE_URL) {
      try {
        await ensureTable(c.env.DATABASE_URL);
        const sql = neon(c.env.DATABASE_URL);
        const payloadStr = typeof payload === "string" ? payload : JSON.stringify(payload ?? {});
        await sql`
          INSERT INTO call_signals (id, from_user_id, to_user_id, call_id, type, payload, caller_name, caller_avatar, caller_role)
          VALUES (${signalItem.id}, ${signalItem.fromUserId}, ${signalItem.toUserId}, ${signalItem.callId}, ${signalItem.type}, ${payloadStr}, ${signalItem.callerName}, ${signalItem.callerAvatar}, ${signalItem.callerRole});
        `;
      } catch {
        // Fallback gracefully to memory
      }
    }

    return successResponse(c, { sent: true, signalId: signalItem.id });
  } catch (err: any) {
    return errorResponse(c, err.message || "Failed to send call signal", 500);
  }
});

// GET /api/v1/calls/signals?userId=...
callsRouter.get("/signals", async (c) => {
  try {
    const userId = c.req.query("userId");
    if (!userId) {
      return successResponse(c, []);
    }

    cleanupMemorySignals();
    const targetUserId = String(userId);

    // Collect from memory
    const matched: CallSignal[] = [];
    const keep: CallSignal[] = [];
    for (const item of memorySignals) {
      if (item.toUserId === targetUserId) {
        matched.push(item);
      } else {
        keep.push(item);
      }
    }
    memorySignals.length = 0;
    memorySignals.push(...keep);

    // Collect from database if available
    let dbSignals: CallSignal[] = [];
    if (c.env.DATABASE_URL) {
      try {
        await ensureTable(c.env.DATABASE_URL);
        const sql = neon(c.env.DATABASE_URL);
        const rows = await sql`
          DELETE FROM call_signals
          WHERE to_user_id = ${targetUserId}
          RETURNING id, from_user_id as "fromUserId", to_user_id as "toUserId", call_id as "callId", type, payload, caller_name as "callerName", caller_avatar as "callerAvatar", caller_role as "callerRole", created_at;
        `;
        if (rows && rows.length > 0) {
          dbSignals = rows.map((r: any) => {
            let parsed = r.payload;
            try {
              parsed = JSON.parse(r.payload);
            } catch {}
            return {
              id: r.id,
              fromUserId: r.fromUserId,
              toUserId: r.toUserId,
              callId: r.callId,
              type: r.type,
              payload: parsed,
              callerName: r.callerName,
              callerAvatar: r.callerAvatar,
              callerRole: r.callerRole,
              timestamp: new Date(r.created_at).getTime()
            };
          });
        }
      } catch {
        // Ignore DB error
      }
    }

    const allSignals = [...matched];
    for (const d of dbSignals) {
      if (!allSignals.some(s => s.id === d.id)) {
        allSignals.push(d);
      }
    }

    return successResponse(c, allSignals);
  } catch (err: any) {
    return errorResponse(c, err.message || "Failed to get call signals", 500);
  }
});

export default callsRouter;
