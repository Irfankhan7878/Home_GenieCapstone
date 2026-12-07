import { Context } from "hono";
import { AppEnv } from "../../types/env";
import { getDb } from "../../db";
import { WorkerService } from "./worker.service";
import {
  UpdateWorkerProfileInput,
  CreateWorkerServiceInput,
  UpdateWorkerServiceInput,
  UpdateAvailabilityInput,
  UpdateJobStatusInput,
  CreateWithdrawalInput,
  SendWorkerMessageInput,
  UploadDocumentInput,
  SubmitVerificationInput,
  UpdateWorkerSettingsInput,
  CreateWorkerTicketInput,
  VerifyArrivalInput,
  RegisterFaceInput,
} from "./worker.schema";
import { successResponse, errorResponse } from "../../utils/response";

export class WorkerController {
  // Helper to extract authenticated worker session
  private static getWorker(c: Context<AppEnv>) {
    const user = c.get("user");
    if (!user?.id) throw new Error("Authentication required");
    return user;
  }

  // ========================================================
  // 1. Dashboard
  // ========================================================
  public static async getDashboard(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getDashboard(db, worker.id);
      return successResponse(c, data, "Worker dashboard overview retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve dashboard", 400);
    }
  }

  // ========================================================
  // 2. Profile & 3. Edit Profile
  // ========================================================
  public static async getProfile(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getProfile(db, worker.id);
      return successResponse(c, data, "Worker profile retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve profile", 400);
    }
  }

  public static async updateProfile(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<UpdateWorkerProfileInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.updateProfile(db, worker.id, input);
      return successResponse(c, data, "Worker profile updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update profile", 400);
    }
  }

  // ========================================================
  // 4. Services Offered & 5. Service Details
  // ========================================================
  public static async getServices(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getServices(db, worker.id);
      return successResponse(c, data, "Offered services retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve services", 400);
    }
  }

  public static async getServiceById(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Service ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getServiceById(db, worker.id, id);
      return successResponse(c, data, "Service details retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Service not found", 404);
    }
  }

  public static async createService(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<CreateWorkerServiceInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.createService(db, worker.id, input);
      return successResponse(c, data, "Service offering added successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to add service", 400);
    }
  }

  public static async updateService(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Service ID is required", 400);
      const input = await c.req.json<UpdateWorkerServiceInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.updateService(db, worker.id, id, input);
      return successResponse(c, data, "Service offering updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update service", 400);
    }
  }

  public static async deleteService(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Service ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.deleteService(db, worker.id, id);
      return successResponse(c, data, "Service offering deleted successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to delete service", 400);
    }
  }

  // ========================================================
  // 6. Available Jobs & Accept Job
  // ========================================================
  public static async getAvailableJobs(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getAvailableJobs(db, worker.id);
      return successResponse(c, data, "Available jobs retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve jobs", 400);
    }
  }

  public static async acceptJob(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Job ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.acceptJob(db, worker.id, id);
      return successResponse(c, data, "Job accepted successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to accept job", 400);
    }
  }

  public static async declineJob(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Job ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.declineJob(db, worker.id, id);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to decline job", 400);
    }
  }

  // ========================================================
  // 7. My Assigned Jobs
  // ========================================================
  public static async getMyJobs(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const status = c.req.query("status");
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getMyJobs(db, worker.id, status);
      return successResponse(c, data, "Assigned jobs retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve assigned jobs", 400);
    }
  }

  // ========================================================
  // 8. Job Details & Status Update
  // ========================================================
  public static async getJobDetails(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Job ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getJobDetails(db, worker.id, id);
      return successResponse(c, data, "Job details retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Job details not found", 404);
    }
  }

  public static async updateJobStatus(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Job ID is required", 400);
      const input = await c.req.json<UpdateJobStatusInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.updateJobStatus(db, worker.id, id, input);
      return successResponse(c, data, `Job status updated to ${input.status}`);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update job status", 400);
    }
  }

  // ========================================================
  // 8B. Biometric Face Arrival & Presence Verification
  // ========================================================
  public static async verifyJobArrival(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Job ID is required", 400);
      const input = await c.req.json<VerifyArrivalInput>();
      const db = getDb(c.env.DATABASE_URL);
      const result = await WorkerService.verifyJobArrival(db, worker.id, id, input);

      if (!result.verified) {
        return errorResponse(c, result, 422, result.message);
      }

      return successResponse(c, result, result.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Arrival face verification failed", 400);
    }
  }

  // ========================================================
  // 8C. Register / Update Worker Face Profile
  // ========================================================
  public static async registerFace(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<RegisterFaceInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.registerFaceProfile(db, worker.id, input);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to register face profile", 400);
    }
  }

  // ========================================================
  // 8D. Get Worker Face Verification Status
  // ========================================================
  public static async getFaceStatus(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getFaceStatus(db, worker.id);
      return successResponse(c, data, "Worker face status retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve face status", 400);
    }
  }

  // ========================================================
  // 9. Availability
  // ========================================================
  public static async getAvailability(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getAvailability(db, worker.id);
      return successResponse(c, data, "Worker availability retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve availability", 400);
    }
  }

  public static async updateAvailability(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<UpdateAvailabilityInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.updateAvailability(db, worker.id, input);
      return successResponse(c, data, "Worker availability updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update availability", 400);
    }
  }

  // ========================================================
  // 10. Work Schedule
  // ========================================================
  public static async getSchedule(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const month = c.req.query("month");
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getSchedule(db, worker.id, month);
      return successResponse(c, data, "Work schedule retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve schedule", 400);
    }
  }

  // ========================================================
  // 11. Earnings & 12. Payment History
  // ========================================================
  public static async getEarnings(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getEarnings(db, worker.id);
      return successResponse(c, data, "Worker earnings retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve earnings", 400);
    }
  }

  public static async getPaymentHistory(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getPaymentHistory(db, worker.id);
      return successResponse(c, data, "Payment history retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve payment history", 400);
    }
  }

  // ========================================================
  // 13. Withdraw Earnings
  // ========================================================
  public static async getWithdrawals(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getWithdrawals(db, worker.id);
      return successResponse(c, data, "Withdrawals retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve withdrawals", 400);
    }
  }

  public static async requestWithdrawal(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<CreateWithdrawalInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.requestWithdrawal(db, worker.id, input);
      return successResponse(c, data, "Withdrawal request submitted successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to submit withdrawal", 400);
    }
  }

  // ========================================================
  // 14. Messages
  // ========================================================
  public static async getConversations(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getConversations(db, worker.id);
      return successResponse(c, data, "Worker conversations retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve conversations", 400);
    }
  }

  public static async getMessages(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const otherUserId = c.req.param("otherUserId");
      if (!otherUserId) return errorResponse(c, "Other user ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getMessages(db, worker.id, otherUserId);
      return successResponse(c, data, "Messages retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve messages", 400);
    }
  }

  public static async sendMessage(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<SendWorkerMessageInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.sendMessage(db, worker.id, input);
      return successResponse(c, data, "Message sent successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to send message", 400);
    }
  }

  // ========================================================
  // 15. Notifications
  // ========================================================
  public static async getNotifications(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getNotifications(db, worker.id);
      return successResponse(c, data, "Notifications retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve notifications", 400);
    }
  }

  public static async markNotificationRead(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Notification ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.markNotificationAsRead(db, worker.id, id);
      return successResponse(c, data, "Notification marked as read");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update notification", 400);
    }
  }

  public static async markAllNotificationsRead(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.markAllNotificationsAsRead(db, worker.id);
      return successResponse(c, data, "All notifications marked as read");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update notifications", 400);
    }
  }

  // ========================================================
  // 16. Reviews & Ratings
  // ========================================================
  public static async getReviews(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getReviews(db, worker.id);
      return successResponse(c, data, "Worker reviews retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve reviews", 400);
    }
  }

  // ========================================================
  // 17. Performance
  // ========================================================
  public static async getPerformance(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getPerformance(db, worker.id);
      return successResponse(c, data, "Performance analytics retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve performance", 400);
    }
  }

  // ========================================================
  // 18. Verification
  // ========================================================
  public static async getVerification(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getVerificationStatus(db, worker.id);
      return successResponse(c, data, "Verification status retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve verification status", 400);
    }
  }

  public static async submitVerification(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<SubmitVerificationInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.submitVerification(db, worker.id, input);
      return successResponse(c, data, "Verification submitted for review successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to submit verification", 400);
    }
  }

  // ========================================================
  // 19. Documents
  // ========================================================
  public static async getDocuments(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getDocuments(db, worker.id);
      return successResponse(c, data, "Documents retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve documents", 400);
    }
  }

  public static async addDocument(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<UploadDocumentInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.addDocument(db, worker.id, input);
      return successResponse(c, data, "Document uploaded successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to upload document", 400);
    }
  }

  public static async deleteDocument(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Document ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.deleteDocument(db, worker.id, id);
      return successResponse(c, data, "Document deleted successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to delete document", 400);
    }
  }

  // ========================================================
  // 20. Settings
  // ========================================================
  public static async getSettings(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getSettings(db, worker.id);
      return successResponse(c, data, "Worker settings retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve settings", 400);
    }
  }

  public static async updateSettings(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<UpdateWorkerSettingsInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.updateSettings(db, worker.id, input);
      return successResponse(c, data, "Worker settings updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update settings", 400);
    }
  }

  // ========================================================
  // 21. Help & Support
  // ========================================================
  public static async getHelpSupport(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const faqs = WorkerService.getFaqs();
      const tickets = await WorkerService.getTickets(db, worker.id);
      return successResponse(c, { faqs, tickets }, "Help & support overview retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve support data", 400);
    }
  }

  public static async getFaqs(c: Context<AppEnv>) {
    const faqs = WorkerService.getFaqs();
    return successResponse(c, faqs, "Worker FAQs retrieved successfully");
  }

  public static async getTickets(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getTickets(db, worker.id);
      return successResponse(c, data, "Support tickets retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve tickets", 400);
    }
  }

  public static async createTicket(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json<CreateWorkerTicketInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.createTicket(db, worker.id, input);
      return successResponse(c, data, "Support ticket created successfully", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to create ticket", 400);
    }
  }

  // ========================================================
  // 22. Cooperative / Company Applications
  // ========================================================
  public static async getCompanies(c: Context<AppEnv>) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getCompanies(db);
      return successResponse(c, data, "Companies list retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve companies", 400);
    }
  }

  public static async applyToCompany(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const input = await c.req.json();
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.applyToCompany(db, worker.id, input);
      return successResponse(c, data, data.message, 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to apply to company", 400);
    }
  }

  public static async getMyApplications(c: Context<AppEnv>) {
    try {
      const worker = WorkerController.getWorker(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await WorkerService.getMyApplications(db, worker.id);
      return successResponse(c, data, "My applications retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve applications", 400);
    }
  }
}
