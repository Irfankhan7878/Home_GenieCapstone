import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { AppEnv } from "../../types/env";
import { UserController } from "./user.controller";
import {
  updateProfileSchema,
  createBookingSchema,
  cancelBookingSchema,
  sendMessageSchema,
  submitReviewSchema,
  recordPaymentSchema,
  updateSettingsSchema,
  createSupportTicketSchema,
} from "./user.schema";
import { authMiddleware, requireOnboarding, requireRole } from "../../middlewares/auth.middleware";
import { errorResponse } from "../../utils/response";

const userRouter = new Hono<AppEnv>();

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
// Public Browse & Marketplace Endpoints
// --------------------------------------------------------
userRouter.get("/marketplace-stats", UserController.getMarketplaceStats);
userRouter.get("/services", UserController.getServices);
userRouter.get("/services/:id", UserController.getServiceById);
userRouter.get("/companies/search", UserController.searchCompanies);

// ========================================================
// Strict Middleware Guard:
// 1. Validates Bearer JWT
// 2. Requires onboardingCompleted == true
// 3. Requires role == "user"
// ========================================================
userRouter.use("*", authMiddleware);
userRouter.use("*", requireOnboarding);
userRouter.use("*", requireRole("user"));

// --------------------------------------------------------
// 1. Profile Management
// --------------------------------------------------------
userRouter.get("/profile", UserController.getProfile);
userRouter.put(
  "/profile",
  zValidator("json", updateProfileSchema, handleValidationError),
  UserController.updateProfile
);

// --------------------------------------------------------
// 2. Search (Protected)
// --------------------------------------------------------
userRouter.get("/workers/search", UserController.searchWorkers);
userRouter.get("/workers/:id", UserController.getWorkerById);

// --------------------------------------------------------
// 3. Bookings
// --------------------------------------------------------
userRouter.post(
  "/bookings",
  zValidator("json", createBookingSchema, handleValidationError),
  UserController.createBooking
);
userRouter.get("/bookings", UserController.getBookings);
userRouter.get("/bookings/:id", UserController.getBookingById);
userRouter.patch(
  "/bookings/:id/cancel",
  zValidator("json", cancelBookingSchema, handleValidationError),
  UserController.cancelBooking
);
userRouter.patch(
  "/bookings/:id/confirm-complete",
  UserController.confirmBookingComplete
);
userRouter.patch(
  "/bookings/:id/status",
  UserController.updateBookingStatus
);

// --------------------------------------------------------
// 4. Saved Workers (Favorites)
// --------------------------------------------------------
userRouter.get("/saved-workers", UserController.getSavedWorkers);
userRouter.post("/saved-workers/:workerProfileId", UserController.saveWorker);
userRouter.delete("/saved-workers/:workerProfileId", UserController.removeSavedWorker);

// --------------------------------------------------------
// 4b. Saved Companies (Favorites)
// --------------------------------------------------------
userRouter.get("/saved-companies", UserController.getSavedCompanies);
userRouter.post("/saved-companies/:companyProfileId", UserController.saveCompany);
userRouter.delete("/saved-companies/:companyProfileId", UserController.removeSavedCompany);

// --------------------------------------------------------
// 5. Messages (Chat)
// --------------------------------------------------------
userRouter.get("/messages/conversations", UserController.getConversations);
userRouter.get("/messages/:otherUserId", UserController.getMessages);
userRouter.post(
  "/messages",
  zValidator("json", sendMessageSchema, handleValidationError),
  UserController.sendMessage
);

// --------------------------------------------------------
// 6. Payments
// --------------------------------------------------------
userRouter.get("/payments", UserController.getPayments);
userRouter.post(
  "/payments",
  zValidator("json", recordPaymentSchema, handleValidationError),
  UserController.recordPayment
);

// --------------------------------------------------------
// 7. Reviews & Ratings
// --------------------------------------------------------
userRouter.post(
  "/reviews",
  zValidator("json", submitReviewSchema, handleValidationError),
  UserController.submitReview
);
userRouter.get("/reviews", UserController.getUserReviews);

// --------------------------------------------------------
// 8. Settings
// --------------------------------------------------------
userRouter.get("/settings", UserController.getSettings);
userRouter.patch(
  "/settings",
  zValidator("json", updateSettingsSchema, handleValidationError),
  UserController.updateSettings
);

// --------------------------------------------------------
// 9. Help & Support
// --------------------------------------------------------
userRouter.get("/support/faqs", UserController.getFaqs);
userRouter.get("/support/tickets", UserController.getTickets);
userRouter.post(
  "/support/tickets",
  zValidator("json", createSupportTicketSchema, handleValidationError),
  UserController.createTicket
);

// --------------------------------------------------------
// 10. Notifications
// --------------------------------------------------------
userRouter.get("/notifications", UserController.getNotifications);
userRouter.get("/notifications/unread-count", UserController.getUnreadCount);
userRouter.patch("/notifications/:id/read", UserController.markAsRead);
userRouter.patch("/notifications/read-all", UserController.markAllAsRead);

export default userRouter;
