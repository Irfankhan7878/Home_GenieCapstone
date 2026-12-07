import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AppEnv } from "../../types/env";
import { PoliceController } from "./police.controller";
import {
  approveVerificationSchema,
  rejectVerificationSchema,
} from "./police.schema";
import { errorResponse } from "../../utils/response";

const policeRouter = new Hono<AppEnv>();

// Helper validation error formatter
const handleValidationError = (result: any, c: any) => {
  if (!result.success) {
    const messages = result.error.errors
      .map((e: any) => `${e.path.join(".") || "payload"}: ${e.message}`)
      .join("; ");
    return errorResponse(c, messages, 400, `Validation error: ${messages}`);
  }
};

// --------------------------------------------------------
// Police Metrics & Stats
// --------------------------------------------------------
policeRouter.get("/stats", PoliceController.getStats);

// --------------------------------------------------------
// Worker Verification Routes
// --------------------------------------------------------
policeRouter.get("/workers", PoliceController.getWorkerRequests);
policeRouter.get("/workers/:id", PoliceController.getWorkerRequestById);
policeRouter.post(
  "/workers/:id/approve",
  zValidator("json", approveVerificationSchema, handleValidationError),
  PoliceController.approveWorkerRequest
);
policeRouter.post(
  "/workers/:id/reject",
  zValidator("json", rejectVerificationSchema, handleValidationError),
  PoliceController.rejectWorkerRequest
);

// --------------------------------------------------------
// Company Verification Routes
// --------------------------------------------------------
policeRouter.get("/companies", PoliceController.getCompanyRequests);
policeRouter.get("/companies/:id", PoliceController.getCompanyRequestById);
policeRouter.post(
  "/companies/:id/approve",
  zValidator("json", approveVerificationSchema, handleValidationError),
  PoliceController.approveCompanyRequest
);
policeRouter.post(
  "/companies/:id/reject",
  zValidator("json", rejectVerificationSchema, handleValidationError),
  PoliceController.rejectCompanyRequest
);

export default policeRouter;
