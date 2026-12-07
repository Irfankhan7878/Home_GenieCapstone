import { createMiddleware } from "hono/factory";
import { verify } from "hono/jwt";
import { eq } from "drizzle-orm";
import { AppEnv, UserSession } from "../types/env";
import { errorResponse } from "../utils/response";
import { getDb, users } from "../db";

interface UserCacheEntry {
  role: string | null;
  onboardingCompleted: boolean;
  accountStatus: string;
  blockedUntil: Date | null;
  timestamp: number;
}

const userAuthCache = new Map<string, UserCacheEntry>();
const CACHE_TTL_MS = 15_000;

export function invalidateUserAuthCache(userId?: string) {
  if (userId) {
    userAuthCache.delete(userId);
  } else {
    userAuthCache.clear();
  }
}

/**
 * Verifies the Bearer JWT token and attaches user session to context
 */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return errorResponse(c, "Authorization token is missing or malformed", 401);
  }

  const token = authHeader.split(" ")[1];

  try {
    const jwtSecret = c.env.JWT_SECRET;
    if (!jwtSecret) {
      return errorResponse(c, "JWT_SECRET is not configured on the server", 500);
    }

    const payload = (await verify(token, jwtSecret, "HS256")) as unknown as UserSession;

    let role = payload.role ?? null;
    let onboardingCompleted = payload.onboardingCompleted ?? false;
    let accountStatus = payload.accountStatus ?? "ACTIVE";

    if (payload.id) {
      const now = Date.now();
      const cached = userAuthCache.get(payload.id);

      if (cached && now - cached.timestamp < CACHE_TTL_MS) {
        role = cached.role ?? role;
        onboardingCompleted = cached.onboardingCompleted ?? onboardingCompleted;
        accountStatus = cached.accountStatus ?? accountStatus;
      } else {
        try {
          const db = getDb(c.env.DATABASE_URL);
          const [dbUser] = await db
            .select({
              role: users.role,
              onboardingCompleted: users.onboardingCompleted,
              accountStatus: users.accountStatus,
              blockedUntil: users.blockedUntil,
              blockReason: users.blockReason,
            })
            .from(users)
            .where(eq(users.id, payload.id))
            .limit(1);

          if (dbUser) {
            role = dbUser.role ?? role;
            onboardingCompleted = dbUser.onboardingCompleted ?? onboardingCompleted;
            accountStatus = dbUser.accountStatus ?? "ACTIVE";

            // Auto-unblock check if temporary block expired
            if (accountStatus === "BLOCKED" && dbUser.blockedUntil) {
              if (new Date(dbUser.blockedUntil) <= new Date()) {
                await db
                  .update(users)
                  .set({
                    accountStatus: "ACTIVE",
                    blockedAt: null,
                    blockedUntil: null,
                    blockReason: "",
                    blockedBy: null,
                    updatedAt: new Date(),
                  })
                  .where(eq(users.id, payload.id));
                accountStatus = "ACTIVE";
              }
            }

            userAuthCache.set(payload.id, {
              role,
              onboardingCompleted,
              accountStatus,
              blockedUntil: dbUser.blockedUntil,
              timestamp: now,
            });
          }
        } catch {
          // Continue with token payload if db query fails
        }
      }
    }

    // Reject non-admin calls for blocked users
    if (accountStatus === "BLOCKED" && role !== "admin") {
      return errorResponse(
        c,
        "Your account is blocked due to a policy violation.",
        403,
        "Forbidden: Account is blocked"
      );
    }

    c.set("user", {
      id: payload.id,
      email: payload.email,
      username: payload.username,
      role,
      onboardingCompleted,
      accountStatus,
    });

    await next();
  } catch {
    return errorResponse(c, "Invalid or expired authorization token", 401);
  }
});

/**
 * Guard ensuring the authenticated user has completed onboarding
 */
export const requireOnboarding = createMiddleware<AppEnv>(async (c, next) => {
  const user = c.get("user");
  if (!user) {
    return errorResponse(c, "Authentication required", 401);
  }

  if (!user.onboardingCompleted) {
    return errorResponse(
      c,
      "Onboarding must be completed to access this resource",
      403,
      "Forbidden: User has not completed onboarding"
    );
  }

  await next();
});

/**
 * Guard ensuring the authenticated user possesses one of the allowed roles
 */
export const requireRole = (...allowedRoles: string[]) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const user = c.get("user");
    if (!user) {
      return errorResponse(c, "Authentication required", 401);
    }

    if (!user.onboardingCompleted || !user.role || !allowedRoles.includes(user.role)) {
      return errorResponse(
        c,
        `Access denied. Requires one of the following roles: ${allowedRoles.join(", ")}`,
        403,
        "Forbidden: Insufficient role permissions"
      );
    }

    await next();
  });
