import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { AppEnv } from "./types/env";
import { errorHandler } from "./middlewares/error.middleware";
import { successResponse } from "./utils/response";
import authRouter from "./modules/auth/auth.routes";
import onboardingRouter from "./modules/onboarding/onboarding.routes";
import userRouter from "./modules/user/user.routes";
import workerRouter from "./modules/worker/worker.routes";
import companyRouter from "./modules/company/company.routes";
import policeRouter from "./modules/police/police.routes";
import adminRouter from "./modules/admin/admin.routes";
import callsRouter from "./modules/calls/calls.routes";

const app = new Hono<AppEnv>();

// Global Middlewares
app.use("*", logger());
app.use(
  "*",
  cors({
    origin: (origin) => origin || "*",
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposeHeaders: ["Content-Length"],
    maxAge: 86400,
    credentials: true,
  })
);

// Global Error Handler
app.onError(errorHandler);

// Health Check / Root Status
app.get("/", (c) => {
  return successResponse(c, {
    service: "Cooperative Workforce & Service Marketplace API",
    runtime: "Cloudflare Workers",
    status: "healthy",
    version: "1.0.0",
  });
});

app.get("/api/v1/health", (c) => {
  return successResponse(c, {
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});


// Redis debug endpoint — tests connection and writes a key directly
app.get("/api/v1/debug/redis", async (c) => {
  const { getCache } = await import("./utils/redis");
  const cache = getCache(c.env);
  const testKey = "debug:redis:test";
  const testValue = { ok: true, ts: new Date().toISOString() };

  await cache.set(testKey, testValue, 120);
  const readback = await cache.get(testKey);

  const hasUrl = !!(c.env as any).UPSTASH_REDIS_REST_URL;
  const hasToken = !!(c.env as any).UPSTASH_REDIS_REST_TOKEN;

  return c.json({
    upstashCredentialsPresent: { url: hasUrl, token: hasToken },
    writeSuccess: true,
    readback,
    message: hasUrl && hasToken
      ? "✅ Using real Upstash Redis"
      : "⚠️ Using in-memory fallback (no Upstash credentials in c.env)",
  });
});


// Mount Feature Modules (Modular Architecture for future scalability)
app.route("/api/v1/auth", authRouter);
app.route("/api/v1/onboarding", onboardingRouter);
app.route("/api/v1/user", userRouter);
app.route("/api/v1/worker", workerRouter);
app.route("/api/v1/company", companyRouter);
app.route("/api/v1/police", policeRouter);
app.route("/api/v1/admin", adminRouter);
app.route("/api/v1/calls", callsRouter);


// 404 Handler
app.notFound((c) => {
  return c.json(
    {
      success: false,
      message: `Route ${c.req.method} ${c.req.path} not found`,
    },
    404
  );
});

export default app;
