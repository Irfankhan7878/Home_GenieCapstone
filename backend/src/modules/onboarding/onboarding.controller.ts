import { Context } from "hono";
import { AppEnv } from "../../types/env";
import { getDb } from "../../db";
import { OnboardingService } from "./onboarding.service";
import { SubmitOnboardingInput } from "./onboarding.schema";
import { successResponse, errorResponse } from "../../utils/response";

export class OnboardingController {
  /**
   * Check current user onboarding status
   * GET /api/v1/onboarding/status
   */
  public static async getStatus(c: Context<AppEnv>) {
    try {
      const sessionUser = c.get("user");
      if (!sessionUser?.id) {
        return errorResponse(c, "Authentication required", 401);
      }

      const db = getDb(c.env.DATABASE_URL);
      const status = await OnboardingService.getStatus(db, sessionUser.id);

      return successResponse(c, status, "Onboarding status retrieved successfully", 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to retrieve onboarding status";
      const statusCode = message.includes("not found") ? 404 : 500;
      return errorResponse(c, message, statusCode);
    }
  }

  /**
   * Get full onboarding profile for authenticated user
   * GET /api/v1/onboarding
   */
  public static async getProfile(c: Context<AppEnv>) {
    try {
      const sessionUser = c.get("user");
      if (!sessionUser?.id) {
        return errorResponse(c, "Authentication required", 401);
      }

      const db = getDb(c.env.DATABASE_URL);
      const data = await OnboardingService.getProfile(db, sessionUser.id);

      return successResponse(c, data, "Onboarding profile retrieved successfully", 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to retrieve onboarding profile";
      const statusCode = message.includes("not found") ? 404 : 500;
      return errorResponse(c, message, statusCode);
    }
  }

  /**
   * Submit initial onboarding profile for a selected role
   * POST /api/v1/onboarding
   */
  public static async submitOnboarding(c: Context<AppEnv>) {
    try {
      const sessionUser = c.get("user");
      if (!sessionUser?.id) {
        return errorResponse(c, "Authentication required", 401);
      }

      const input = await c.req.json<SubmitOnboardingInput>();
      const db = getDb(c.env.DATABASE_URL);

      const result = await OnboardingService.submitOnboarding(db, sessionUser.id, input);

      return successResponse(c, result, "Onboarding completed successfully", 201);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Onboarding failed";
      let status = 400;

      if (message.includes("already completed onboarding") || message.includes("Duplicate")) {
        status = 409; // Conflict
      } else if (message.includes("not found")) {
        status = 404;
      }

      return errorResponse(c, message, status as any);
    }
  }

  /**
   * Quick Join as any role (when onboarding enforcement is toggled OFF by admin or for rapid dummy testing)
   * POST /api/v1/onboarding/quick-join
   */
  public static async quickJoin(c: Context<AppEnv>) {
    try {
      const sessionUser = c.get("user");
      if (!sessionUser?.id) {
        return errorResponse(c, "Authentication required", 401);
      }

      const body = await c.req.json<{ role: "user" | "worker" | "company"; profession?: string; organizationName?: string }>();
      if (!body.role || !["user", "worker", "company"].includes(body.role)) {
        return errorResponse(c, "Role must be 'user', 'worker', or 'company'", 400);
      }

      const db = getDb(c.env.DATABASE_URL);
      const result = await OnboardingService.quickJoinRole(db, sessionUser.id, body.role, {
        profession: body.profession,
        organizationName: body.organizationName,
      });

      return successResponse(c, result, `Directly joined as ${body.role}`, 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Quick join failed";
      return errorResponse(c, message, 500);
    }
  }
}
