import { Context } from "hono";
import { AppEnv } from "../../types/env";
import { getDb } from "../../db";
import { AuthService } from "./auth.service";
import { SignupInput, LoginInput } from "./auth.schema";
import { successResponse, errorResponse } from "../../utils/response";

export class AuthController {
  /**
   * Handle user signup
   * POST /api/v1/auth/signup
   */
  public static async signup(c: Context<AppEnv>) {
    try {
      const input = await c.req.json<SignupInput>();
      const db = getDb(c.env.DATABASE_URL);

      const result = await AuthService.signup(db, input);

      return successResponse(c, result, "User registered successfully. Please log in.", 201);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Signup failed";
      const status = message.includes("already exists") || message.includes("taken") ? 409 : 400;
      return errorResponse(c, message, status);
    }
  }

  /**
   * Handle user login
   * POST /api/v1/auth/login
   */
  public static async login(c: Context<AppEnv>) {
    try {
      const input = await c.req.json<LoginInput>();
      const db = getDb(c.env.DATABASE_URL);
      const jwtSecret = c.env.JWT_SECRET;
      if (!jwtSecret) {
        return errorResponse(c, "JWT_SECRET is not configured on the server", 500);
      }

      const result = await AuthService.login(db, input, jwtSecret);

      return successResponse(c, result, "Login successful", 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Login failed";
      const status = message.includes("Invalid") ? 401 : 400;
      return errorResponse(c, message, status);
    }
  }

  /**
   * Get current authenticated user profile
   * GET /api/v1/auth/me
   */
  public static async getMe(c: Context<AppEnv>) {
    try {
      const sessionUser = c.get("user");
      if (!sessionUser?.id) {
        return errorResponse(c, "Unauthorized", 401);
      }

      const db = getDb(c.env.DATABASE_URL);
      const user = await AuthService.getUserById(db, sessionUser.id);

      return successResponse(c, { user }, "User profile retrieved successfully", 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to fetch user profile";
      return errorResponse(c, message, 404);
    }
  }

  /**
   * Handle forgot password
   * POST /api/v1/auth/forgot-password
   */
  public static async forgotPassword(c: Context<AppEnv>) {
    try {
      const { email } = await c.req.json<{ email: string }>();
      const db = getDb(c.env.DATABASE_URL);
      const resendApiKey = c.env.RESEND_API_KEY;

      const result = await AuthService.forgotPassword(db, email, resendApiKey);

      return successResponse(c, result, result.message, 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to process forgot password request";
      return errorResponse(c, message, 400);
    }
  }

  /**
   * Handle reset password
   * POST /api/v1/auth/reset-password
   */
  public static async resetPassword(c: Context<AppEnv>) {
    try {
      const { email, otp, newPassword } = await c.req.json<{ email: string, otp: string, newPassword: string }>();
      const db = getDb(c.env.DATABASE_URL);

      const result = await AuthService.resetPassword(db, email, otp, newPassword);

      return successResponse(c, result, result.message, 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to reset password";
      const status = message.includes("expired") || message.includes("Invalid") ? 401 : 400;
      return errorResponse(c, message, status);
    }
  }
}
