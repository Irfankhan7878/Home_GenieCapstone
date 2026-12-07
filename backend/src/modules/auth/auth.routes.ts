import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AppEnv } from "../../types/env";
import { signupSchema, loginSchema } from "./auth.schema";
import { AuthController } from "./auth.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { errorResponse } from "../../utils/response";

const authRouter = new Hono<AppEnv>();

// Public routes
authRouter.post(
  "/signup",
  zValidator("json", signupSchema, (result, c) => {
    if (!result.success) {
      const messages = result.error.errors
        .map((e) => `${e.path.join(".") || "payload"}: ${e.message}`)
        .join("; ");
      console.warn(`⚠️ [Signup Validation Failed]: ${messages}`);
      return errorResponse(c, messages, 400, `Validation error: ${messages}`);
    }
  }),
  AuthController.signup
);

authRouter.post(
  "/login",
  zValidator("json", loginSchema, (result, c) => {
    if (!result.success) {
      const messages = result.error.errors.map((e) => e.message).join("; ");
      return errorResponse(c, messages, 400, "Invalid login request payload");
    }
  }),
  AuthController.login
);

authRouter.post("/forgot-password", AuthController.forgotPassword);
authRouter.post("/reset-password", AuthController.resetPassword);

// Protected routes (requires Bearer JWT token)
authRouter.get("/me", authMiddleware, AuthController.getMe);

export default authRouter;
