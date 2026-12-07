import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AppEnv } from "../../types/env";
import { AdminController } from "./admin.controller";
import {
  updateControlSchema,
  updateUserStatusSchema,
  blockUserSchema,
  updateCompanyStatusSchema,
  updateWorkerStatusSchema,
  processVerificationSchema,
  bulkImportSchema,
  massBookingSchema,
  csvBookingImportSchema,
} from "./admin.schema";
import { authMiddleware, requireRole } from "../../middlewares/auth.middleware";
import { errorResponse } from "../../utils/response";

const adminRouter = new Hono<AppEnv>();

// Helper validation error handler
const handleValidationError = (result: any, c: any) => {
  if (!result.success) {
    const messages = result.error.errors
      .map((e: any) => `${e.path.join(".") || "payload"}: ${e.message}`)
      .join("; ");
    return errorResponse(c, messages, 400, `Validation error: ${messages}`);
  }
};

// Public / System Awareness Endpoint:
adminRouter.get("/settings", AdminController.getSettings);

// ========================================================
// Strict Middleware Guard:
// Requires valid JWT token with role == "admin"
// ========================================================
adminRouter.use("*", authMiddleware);
adminRouter.use("*", requireRole("admin"));

// 1. Overview & Analytics
adminRouter.get("/overview", AdminController.getOverview);

// 2. System Settings
adminRouter.post(
  "/settings",
  zValidator("json", updateControlSchema, handleValidationError),
  AdminController.updateSetting
);

// 3. User Management & Blocking
adminRouter.get("/users", AdminController.getUsers);
adminRouter.patch(
  "/users/:id/status",
  zValidator("json", updateUserStatusSchema, handleValidationError),
  AdminController.updateUserStatus
);
adminRouter.post(
  "/users/:id/block",
  zValidator("json", blockUserSchema, handleValidationError),
  AdminController.blockUser
);
adminRouter.post("/users/:id/unblock", AdminController.unblockUser);
adminRouter.get("/users/:id/block-history", AdminController.getUserBlockHistory);

// Financials & Reports
adminRouter.get("/earnings", AdminController.getEarnings);
adminRouter.get("/reports", AdminController.getReports);

// 4. Company Management
adminRouter.get("/companies", AdminController.getCompanies);
adminRouter.patch(
  "/companies/:id/status",
  zValidator("json", updateCompanyStatusSchema, handleValidationError),
  AdminController.updateCompanyStatus
);

// 5. Worker Management
adminRouter.get("/workers", AdminController.getWorkers);
adminRouter.patch(
  "/workers/:id/status",
  zValidator("json", updateWorkerStatusSchema, handleValidationError),
  AdminController.updateWorkerStatus
);

// 6. Central Verification Queue
adminRouter.get("/verifications", AdminController.getVerificationQueue);
adminRouter.post(
  "/verifications/process",
  zValidator("json", processVerificationSchema, handleValidationError),
  AdminController.processVerification
);

// 7. Bookings & Demand Forecasting Engine
adminRouter.get("/bookings", AdminController.getBookings);
adminRouter.get("/bookings/stats", AdminController.getDemandStats);
adminRouter.post(
  "/bookings/mass-create",
  zValidator("json", massBookingSchema, handleValidationError),
  AdminController.createMassBookings
);
adminRouter.post(
  "/bookings/csv-import",
  zValidator("json", csvBookingImportSchema, handleValidationError),
  AdminController.ingestCsvBookings
);
adminRouter.delete("/bookings/clear-test", AdminController.clearTestBookings);
adminRouter.delete("/bookings/:id", AdminController.deleteBooking);

// 8. Bulk Import & Testing Engine
adminRouter.post(
  "/bulk-import",
  zValidator("json", bulkImportSchema, handleValidationError),
  AdminController.bulkImport
);
adminRouter.get("/bulk-batches", AdminController.getBulkBatches);
adminRouter.delete("/bulk-batches/:id", AdminController.rollbackBatch);

// 9. Audit Logs History
adminRouter.get("/audit-logs", AdminController.getAuditLogs);

export default adminRouter;

