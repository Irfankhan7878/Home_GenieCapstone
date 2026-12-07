import { Context } from "hono";
import { AppEnv } from "../../types/env";
import { getDb } from "../../db";
import { UserService } from "./user.service";
import {
  UpdateProfileInput,
  CreateBookingInput,
  CancelBookingInput,
  SendMessageInput,
  SubmitReviewInput,
  RecordPaymentInput,
  UpdateSettingsInput,
  CreateSupportTicketInput,
} from "./user.schema";
import { successResponse, errorResponse } from "../../utils/response";

export class UserController {
  // Helper to extract authenticated user
  private static getUser(c: Context<AppEnv>) {
    const user = c.get("user");
    if (!user?.id) throw new Error("Authentication required");
    return user;
  }

  // 1. Profile
  public static async getProfile(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getProfile(db, user.id, c.env);
      return successResponse(c, data, "User profile retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve profile", 400);
    }
  }

  public static async updateProfile(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const input = await c.req.json<UpdateProfileInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.updateProfile(db, user.id, input, c.env);
      return successResponse(c, data, "Profile updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update profile", 400);
    }
  }

  // 2. Services & Search
  public static async getServices(c: Context<AppEnv>) {
    try {
      const category = c.req.query("category");
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getServices(db, category, c.env);
      return successResponse(c, data, "Services retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve services", 400);
    }
  }

  public static async getServiceById(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Service ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getServiceById(db, id, c.env);
      return successResponse(c, data, "Service details retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Service not found", 404);
    }
  }

  public static async searchWorkers(c: Context<AppEnv>) {
    try {
      const query = c.req.query("query");
      const profession = c.req.query("profession");
      const city = c.req.query("city");
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.searchWorkers(db, query, profession, city, c.env);
      return successResponse(c, data, "Workers search results");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Search failed", 400);
    }
  }

  public static async searchCompanies(c: Context<AppEnv>) {
    try {
      const query = c.req.query("query") || c.req.query("search");
      const category = c.req.query("category");
      const city = c.req.query("city");
      const state = c.req.query("state");
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.searchCompanies(db, query, category, city, state, c.env);
      return successResponse(c, data, "Companies search results");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Search failed", 400);
    }
  }

  public static async getMarketplaceStats(c: Context<AppEnv>) {
    try {
      const city = c.req.query("city");
      const state = c.req.query("state");
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getMarketplaceStats(db, city, state);
      return successResponse(c, data, "Marketplace statistics retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to load statistics", 400);
    }
  }

  public static async getWorkerById(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Worker profile ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getWorkerById(db, id);
      return successResponse(c, data, "Worker profile retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Worker not found", 404);
    }
  }

  // 3. Bookings
  public static async createBooking(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const input = await c.req.json<CreateBookingInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.createBooking(db, user.id, input);
      return successResponse(c, data, "Booking created successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Booking creation failed", 400);
    }
  }

  public static async getBookings(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const status = c.req.query("status");
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getBookings(db, user.id, status, c.env);
      return successResponse(c, data, "Bookings retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve bookings", 400);
    }
  }

  public static async getBookingById(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Booking ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getBookingById(db, user.id, id);
      return successResponse(c, data, "Booking details retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Booking not found", 404);
    }
  }

  public static async cancelBooking(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Booking ID is required", 400);
      const input = await c.req.json<CancelBookingInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.cancelBooking(db, user.id, id, input.cancellationReason);
      return successResponse(c, data, "Booking cancelled successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Cancellation failed", 400);
    }
  }

  public static async confirmBookingComplete(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Booking ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.confirmBookingComplete(db, user.id, id);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Confirmation failed", 400);
    }
  }

  public static async updateBookingStatus(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Booking ID is required", 400);
      const body = await c.req.json().catch(() => ({}));
      const db = getDb(c.env.DATABASE_URL);

      if (body.status === "completed") {
        const data = await UserService.confirmBookingComplete(db, user.id, id);
        return successResponse(c, data, data.message);
      } else if (body.status === "cancelled") {
        const data = await UserService.cancelBooking(db, user.id, id, body.notes || "Cancelled by customer");
        return successResponse(c, data, "Booking cancelled successfully");
      }

      return successResponse(c, { success: true }, "Booking status updated");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update booking status", 400);
    }
  }

  // 4. Saved Workers
  public static async getSavedWorkers(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getSavedWorkers(db, user.id, c.env);
      return successResponse(c, data, "Saved workers retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve saved workers", 400);
    }
  }

  public static async saveWorker(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const workerProfileId = c.req.param("workerProfileId");
      if (!workerProfileId) return errorResponse(c, "Worker profile ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.saveWorker(db, user.id, workerProfileId, c.env);
      return successResponse(c, data, data.message, 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to save worker", 400);
    }
  }

  public static async removeSavedWorker(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const workerProfileId = c.req.param("workerProfileId");
      if (!workerProfileId) return errorResponse(c, "Worker profile ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.removeSavedWorker(db, user.id, workerProfileId, c.env);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to remove saved worker", 400);
    }
  }

  // 4b. Saved Companies
  public static async getSavedCompanies(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getSavedCompanies(db, user.id, c.env);
      return successResponse(c, data, "Saved companies retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve saved companies", 400);
    }
  }

  public static async saveCompany(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const companyProfileId = c.req.param("companyProfileId");
      if (!companyProfileId) return errorResponse(c, "Company profile ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.saveCompany(db, user.id, companyProfileId, c.env);
      return successResponse(c, data, data.message, 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to save company", 400);
    }
  }

  public static async removeSavedCompany(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const companyProfileId = c.req.param("companyProfileId");
      if (!companyProfileId) return errorResponse(c, "Company profile ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.removeSavedCompany(db, user.id, companyProfileId, c.env);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to remove saved company", 400);
    }
  }

  // 5. Messages
  public static async getConversations(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getConversations(db, user.id);
      return successResponse(c, data, "Conversations retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve conversations", 400);
    }
  }

  public static async getMessages(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const otherUserId = c.req.param("otherUserId");
      if (!otherUserId) return errorResponse(c, "Other user ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getMessages(db, user.id, otherUserId);
      return successResponse(c, data, "Messages retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve messages", 400);
    }
  }

  public static async sendMessage(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const input = await c.req.json<SendMessageInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.sendMessage(db, user.id, input);
      return successResponse(c, data, "Message sent successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to send message", 400);
    }
  }

  // 6. Payments
  public static async getPayments(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getPayments(db, user.id, c.env);
      return successResponse(c, data, "Payments retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve payments", 400);
    }
  }

  public static async recordPayment(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const input = await c.req.json<RecordPaymentInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.recordPayment(db, user.id, input);
      return successResponse(c, data, "Payment processed successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Payment failed", 400);
    }
  }

  // 7. Reviews
  public static async submitReview(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const input = await c.req.json<SubmitReviewInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.submitReview(db, user.id, input, c.env);
      return successResponse(c, data, "Review submitted successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to submit review", 400);
    }
  }

  public static async getUserReviews(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getUserReviews(db, user.id, c.env);
      return successResponse(c, data, "User reviews retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve reviews", 400);
    }
  }

  // 8. Settings
  public static async getSettings(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getSettings(db, user.id, c.env);
      return successResponse(c, data, "Settings retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve settings", 400);
    }
  }

  public static async updateSettings(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const input = await c.req.json<UpdateSettingsInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.updateSettings(db, user.id, input, c.env);
      return successResponse(c, data, "Settings updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update settings", 400);
    }
  }

  // 9. Help & Support
  public static async getFaqs(c: Context<AppEnv>) {
    const data = UserService.getFaqs();
    return successResponse(c, data, "FAQs retrieved successfully");
  }

  public static async getTickets(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getTickets(db, user.id, c.env);
      return successResponse(c, data, "Support tickets retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve tickets", 400);
    }
  }

  public static async createTicket(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const input = await c.req.json<CreateSupportTicketInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.createTicket(db, user.id, input);
      return successResponse(c, data, "Support ticket submitted successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to submit ticket", 400);
    }
  }

  // 10. Notifications
  public static async getNotifications(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getNotifications(db, user.id, c.env);
      return successResponse(c, data, "Notifications retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve notifications", 400);
    }
  }

  public static async getUnreadCount(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.getUnreadCount(db, user.id, c.env);
      return successResponse(c, data, "Unread count retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve unread count", 400);
    }
  }

  public static async markAsRead(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Notification ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.markAsRead(db, user.id, id, c.env);
      return successResponse(c, data, "Notification marked as read");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update notification", 400);
    }
  }

  public static async markAllAsRead(c: Context<AppEnv>) {
    try {
      const user = UserController.getUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await UserService.markAllAsRead(db, user.id, c.env);
      return successResponse(c, data, "All notifications marked as read");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update notifications", 400);
    }
  }
}
