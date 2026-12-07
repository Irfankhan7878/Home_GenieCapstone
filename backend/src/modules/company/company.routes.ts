import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AppEnv } from "../../types/env";
import { CompanyController } from "./company.controller";
import {
  assignWorkerSchema,
  enrollWorkerSchema,
  updateCompanyProfileSchema,
  updateCompanySettingsSchema,
  sendWorkersToPoliceSchema,
} from "./company.schema";
import {
  authMiddleware,
  requireOnboarding,
  requireRole,
} from "../../middlewares/auth.middleware";
import { errorResponse } from "../../utils/response";

const companyRouter = new Hono<AppEnv>();

// Helper validation error formatter
const handleValidationError = (result: any, c: any) => {
  if (!result.success) {
    const messages = result.error.errors
      .map((e: any) => `${e.path.join(".") || "payload"}: ${e.message}`)
      .join("; ");
    return errorResponse(c, messages, 400, `Validation error: ${messages}`);
  }
};

// ========================================================
// Strict Middleware Guard:
// 1. Validates Bearer JWT
// 2. Requires onboardingCompleted == true
// 3. Requires role == "company"
// ========================================================
companyRouter.use("*", authMiddleware);
companyRouter.use("*", requireOnboarding);
companyRouter.use("*", requireRole("company"));

// --------------------------------------------------------
// 1. Dashboard
// --------------------------------------------------------
companyRouter.get("/dashboard", CompanyController.getDashboard);

// --------------------------------------------------------
// 2. Company Profile
// --------------------------------------------------------
companyRouter.get("/profile", CompanyController.getProfile);
companyRouter.put(
  "/profile",
  zValidator("json", updateCompanyProfileSchema, handleValidationError),
  CompanyController.updateProfile
);

// --------------------------------------------------------
// 3. Service Requests & Fair Automated Dispatch
// --------------------------------------------------------
companyRouter.get("/requests", CompanyController.getServiceRequests);
companyRouter.get("/requests/:id", CompanyController.getServiceRequestDetails);

// Automated Fair Allocation Routes
companyRouter.post("/requests/:id/auto-assign", CompanyController.autoAssignWorker);
companyRouter.post("/requests/:id/send-request", CompanyController.sendOpportunityRequest);
companyRouter.post("/requests/:id/re-route", CompanyController.reRouteRequest);
companyRouter.post("/requests/auto-dispatch-all", CompanyController.autoDispatchAll);

// Manual Assignment / Unassignment
companyRouter.post(
  "/requests/:id/assign",
  zValidator("json", assignWorkerSchema, handleValidationError),
  CompanyController.manualAssignWorker
);
companyRouter.post("/requests/:id/unassign", CompanyController.unassignWorker);

// --------------------------------------------------------
// 4. Company Workers (My Workers)
// --------------------------------------------------------
companyRouter.get("/workers", CompanyController.getWorkers);
companyRouter.post(
  "/workers",
  zValidator("json", enrollWorkerSchema, handleValidationError),
  CompanyController.enrollWorker
);
companyRouter.delete("/workers/:workerId", CompanyController.removeWorker);

// --------------------------------------------------------
// Police Verification & Job Applicants (Cooperative Hiring Workflow)
// --------------------------------------------------------
companyRouter.get("/police-status", CompanyController.getPoliceStatus);
companyRouter.get("/applicants", CompanyController.getApplicants);
companyRouter.post(
  "/workers/send-to-police",
  zValidator("json", sendWorkersToPoliceSchema, handleValidationError),
  CompanyController.sendWorkersToPolice
);
companyRouter.post("/applicants/:id/hire", CompanyController.hireApplicant);

// --------------------------------------------------------
// 5. Assignments Page
// --------------------------------------------------------
companyRouter.get("/assignments", CompanyController.getAssignments);

// --------------------------------------------------------
// 6. Active Services Page
// --------------------------------------------------------
companyRouter.get("/active-services", CompanyController.getActiveServices);

// --------------------------------------------------------
// 7. Performance Analytics
// --------------------------------------------------------
companyRouter.get("/performance", CompanyController.getPerformance);

// --------------------------------------------------------
// 8. Earnings & Ledger
// --------------------------------------------------------
companyRouter.get("/earnings", CompanyController.getEarnings);

// --------------------------------------------------------
// 9. Notifications
// --------------------------------------------------------
companyRouter.get("/notifications", CompanyController.getNotifications);
companyRouter.patch("/notifications/:id/read", CompanyController.markNotificationRead);
companyRouter.patch("/notifications/read-all", CompanyController.markAllNotificationsRead);

// --------------------------------------------------------
// 10. Settings
// --------------------------------------------------------
companyRouter.get("/settings", CompanyController.getSettings);
companyRouter.patch(
  "/settings",
  zValidator("json", updateCompanySettingsSchema, handleValidationError),
  CompanyController.updateSettings
);

export default companyRouter;
