import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AppEnv } from "../../types/env";
import { WorkerController } from "./worker.controller";
import {
  updateWorkerProfileSchema,
  createWorkerServiceSchema,
  updateWorkerServiceSchema,
  updateAvailabilitySchema,
  updateJobStatusSchema,
  createWithdrawalSchema,
  sendWorkerMessageSchema,
  uploadDocumentSchema,
  submitVerificationSchema,
  updateWorkerSettingsSchema,
  createWorkerTicketSchema,
  applyToCompanySchema,
  verifyArrivalSchema,
  registerFaceSchema,
} from "./worker.schema";
import { authMiddleware, requireOnboarding, requireRole } from "../../middlewares/auth.middleware";
import { errorResponse } from "../../utils/response";

const workerRouter = new Hono<AppEnv>();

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
// 3. Requires role == "worker"
// ========================================================
workerRouter.use("*", authMiddleware);
workerRouter.use("*", requireOnboarding);
workerRouter.use("*", requireRole("worker"));

// --------------------------------------------------------
// 1. Dashboard
// --------------------------------------------------------
workerRouter.get("/dashboard", WorkerController.getDashboard);

// --------------------------------------------------------
// 2. Profile & 3. Edit Profile
// --------------------------------------------------------
workerRouter.get("/profile", WorkerController.getProfile);
workerRouter.put(
  "/profile",
  zValidator("json", updateWorkerProfileSchema, handleValidationError),
  WorkerController.updateProfile
);
workerRouter.put(
  "/profile/edit",
  zValidator("json", updateWorkerProfileSchema, handleValidationError),
  WorkerController.updateProfile
);

// --------------------------------------------------------
// 4. Services Offered & 5. Service Details
// --------------------------------------------------------
workerRouter.get("/services", WorkerController.getServices);
workerRouter.post(
  "/services",
  zValidator("json", createWorkerServiceSchema, handleValidationError),
  WorkerController.createService
);
workerRouter.get("/services/:id", WorkerController.getServiceById);
workerRouter.get("/service-details/:id", WorkerController.getServiceById);
workerRouter.put(
  "/services/:id",
  zValidator("json", updateWorkerServiceSchema, handleValidationError),
  WorkerController.updateService
);
workerRouter.delete("/services/:id", WorkerController.deleteService);

// --------------------------------------------------------
// 6. Available Jobs & Accept
// --------------------------------------------------------
workerRouter.get("/jobs", WorkerController.getAvailableJobs);
workerRouter.post("/jobs/:id/accept", WorkerController.acceptJob);
workerRouter.post("/jobs/:id/decline", WorkerController.declineJob);

// --------------------------------------------------------
// 7. My Assigned Jobs
// --------------------------------------------------------
workerRouter.get("/my-jobs", WorkerController.getMyJobs);

// --------------------------------------------------------
// 8. Job Details & Status Updates
// --------------------------------------------------------
workerRouter.get("/jobs/:id", WorkerController.getJobDetails);
workerRouter.get("/job-details/:id", WorkerController.getJobDetails);
workerRouter.patch(
  "/jobs/:id/status",
  zValidator("json", updateJobStatusSchema, handleValidationError),
  WorkerController.updateJobStatus
);
workerRouter.post(
  "/jobs/:id/verify-arrival",
  zValidator("json", verifyArrivalSchema, handleValidationError),
  WorkerController.verifyJobArrival
);
workerRouter.post(
  "/register-face",
  zValidator("json", registerFaceSchema, handleValidationError),
  WorkerController.registerFace
);
workerRouter.get("/face-status", WorkerController.getFaceStatus);

// --------------------------------------------------------
// 9. Availability (Manual toggle + 10 AM-10 PM shift calculation)
// --------------------------------------------------------
workerRouter.get("/availability", WorkerController.getAvailability);
workerRouter.put(
  "/availability",
  zValidator("json", updateAvailabilitySchema, handleValidationError),
  WorkerController.updateAvailability
);

// --------------------------------------------------------
// 10. Work Schedule
// --------------------------------------------------------
workerRouter.get("/schedule", WorkerController.getSchedule);

// --------------------------------------------------------
// 11. Earnings & 12. Payment History
// --------------------------------------------------------
workerRouter.get("/earnings", WorkerController.getEarnings);
workerRouter.get("/payment-history", WorkerController.getPaymentHistory);

// --------------------------------------------------------
// 13. Withdraw Earnings
// --------------------------------------------------------
workerRouter.get("/withdraw", WorkerController.getWithdrawals);
workerRouter.post(
  "/withdraw",
  zValidator("json", createWithdrawalSchema, handleValidationError),
  WorkerController.requestWithdrawal
);

// --------------------------------------------------------
// 14. Messages (Communication with customers/cooperatives)
// --------------------------------------------------------
workerRouter.get("/messages", WorkerController.getConversations);
workerRouter.get("/messages/:otherUserId", WorkerController.getMessages);
workerRouter.post(
  "/messages",
  zValidator("json", sendWorkerMessageSchema, handleValidationError),
  WorkerController.sendMessage
);

// --------------------------------------------------------
// 15. Notifications
// --------------------------------------------------------
workerRouter.get("/notifications", WorkerController.getNotifications);
workerRouter.patch("/notifications/:id/read", WorkerController.markNotificationRead);
workerRouter.patch("/notifications/read-all", WorkerController.markAllNotificationsRead);

// --------------------------------------------------------
// 16. Reviews & Ratings
// --------------------------------------------------------
workerRouter.get("/reviews", WorkerController.getReviews);

// --------------------------------------------------------
// 17. Performance Analytics
// --------------------------------------------------------
workerRouter.get("/performance", WorkerController.getPerformance);

// --------------------------------------------------------
// 18. Verification Status & Submission
// --------------------------------------------------------
workerRouter.get("/verification", WorkerController.getVerification);
workerRouter.post(
  "/verification/submit",
  zValidator("json", submitVerificationSchema, handleValidationError),
  WorkerController.submitVerification
);
workerRouter.post(
  "/verification",
  zValidator("json", submitVerificationSchema, handleValidationError),
  WorkerController.submitVerification
);

// --------------------------------------------------------
// 19. Documents
// --------------------------------------------------------
workerRouter.get("/documents", WorkerController.getDocuments);
workerRouter.post(
  "/documents",
  zValidator("json", uploadDocumentSchema, handleValidationError),
  WorkerController.addDocument
);
workerRouter.delete("/documents/:id", WorkerController.deleteDocument);

// --------------------------------------------------------
// 20. Settings
// --------------------------------------------------------
workerRouter.get("/settings", WorkerController.getSettings);
workerRouter.patch(
  "/settings",
  zValidator("json", updateWorkerSettingsSchema, handleValidationError),
  WorkerController.updateSettings
);

// --------------------------------------------------------
// 21. Help & Support
// --------------------------------------------------------
workerRouter.get("/help-support", WorkerController.getHelpSupport);
workerRouter.get("/help-support/faqs", WorkerController.getFaqs);
workerRouter.get("/help-support/tickets", WorkerController.getTickets);
workerRouter.post(
  "/help-support/tickets",
  zValidator("json", createWorkerTicketSchema, handleValidationError),
  WorkerController.createTicket
);

// --------------------------------------------------------
// 22. Cooperative Applications
// --------------------------------------------------------
workerRouter.get("/companies", WorkerController.getCompanies);
workerRouter.post(
  "/apply-company",
  zValidator("json", applyToCompanySchema, handleValidationError),
  WorkerController.applyToCompany
);
workerRouter.get("/my-applications", WorkerController.getMyApplications);

export default workerRouter;
