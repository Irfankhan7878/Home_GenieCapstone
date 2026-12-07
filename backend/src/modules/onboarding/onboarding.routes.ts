import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AppEnv } from "../../types/env";
import { submitOnboardingSchema } from "./onboarding.schema";
import { OnboardingController } from "./onboarding.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { errorResponse } from "../../utils/response";

const onboardingRouter = new Hono<AppEnv>();

// All onboarding endpoints require Bearer JWT authentication
onboardingRouter.use("*", authMiddleware);

// 1. Check onboarding status
onboardingRouter.get("/status", OnboardingController.getStatus);

// 2. Get onboarding profile details
onboardingRouter.get("/", OnboardingController.getProfile);

// 3. Submit onboarding for selected role
onboardingRouter.post(
  "/",
  zValidator("json", submitOnboardingSchema, (result, c) => {
    if (!result.success) {
      const messages = result.error.errors
        .map((e) => `${e.path.join(".") || "payload"}: ${e.message}`)
        .join("; ");
      console.warn(`⚠️ [Onboarding Validation Failed]: ${messages}`);
      return errorResponse(c, messages, 400, `Validation error: ${messages}`);
    }
  }),
  OnboardingController.submitOnboarding
);

// 4. Quick Join for bypass/test mode when onboarding is turned OFF
onboardingRouter.post("/quick-join", OnboardingController.quickJoin);

export default onboardingRouter;
