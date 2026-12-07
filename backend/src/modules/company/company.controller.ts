import { Context } from "hono";
import { AppEnv } from "../../types/env";
import { getDb } from "../../db";
import { CompanyService } from "./company.service";
import { successResponse, errorResponse } from "../../utils/response";

export class CompanyController {
  private static getCompanyUser(c: Context<AppEnv>) {
    const user = c.get("user");
    if (!user?.id) throw new Error("Authentication required");
    return user;
  }

  // 1. Dashboard
  public static async getDashboard(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getDashboard(db, company.id);
      return successResponse(c, data, "Company dashboard overview retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve dashboard", 400);
    }
  }

  // 2. Profile
  public static async getProfile(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getProfile(db, company.id);
      return successResponse(c, data, "Company profile retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve profile", 400);
    }
  }

  public static async updateProfile(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const input = await c.req.json();
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.updateProfile(db, company.id, input);
      return successResponse(c, data, "Company profile updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update profile", 400);
    }
  }

  // 3. Service Requests Listing
  public static async getServiceRequests(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const status = c.req.query("status");
      const urgency = c.req.query("urgency");
      const search = c.req.query("search");
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getServiceRequests(db, company.id, {
        status,
        urgency,
        search,
      });
      return successResponse(c, data, "Service requests retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve service requests", 400);
    }
  }

  // 4. Service Request Details + Ranked Candidates
  public static async getServiceRequestDetails(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const requestId = c.req.param("id");
      if (!requestId) return errorResponse(c, "Request ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getServiceRequestDetails(db, company.id, requestId);
      return successResponse(c, data, "Service request details retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve request details", 400);
    }
  }

  // 5. Automated Fair Assignment
  public static async autoAssignWorker(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const requestId = c.req.param("id");
      if (!requestId) return errorResponse(c, "Request ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.autoAssignWorker(db, company.id, requestId);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Auto-assignment failed", 400);
    }
  }

  // 5.1 Send Automated Opportunity Request to Worker
  public static async sendOpportunityRequest(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const requestId = c.req.param("id");
      if (!requestId) return errorResponse(c, "Request ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.sendOpportunityRequest(db, company.id, requestId);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to send automated request", 400);
    }
  }

  // 5.2 Re-Route Opportunity to Next Worker
  public static async reRouteRequest(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const requestId = c.req.param("id");
      if (!requestId) return errorResponse(c, "Request ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.reRouteRequest(db, company.id, requestId);
      return successResponse(c, data, "Opportunity re-routed to next eligible worker");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to re-route request", 400);
    }
  }

  // 6. Batch Auto-Dispatch All Pending Requests
  public static async autoDispatchAll(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.autoDispatchAll(db, company.id);
      return successResponse(c, data, "Batch automated dispatch completed");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Batch auto-dispatch failed", 400);
    }
  }

  // 7. Manual Worker Assignment (Override)
  public static async manualAssignWorker(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const requestId = c.req.param("id");
      if (!requestId) return errorResponse(c, "Request ID is required", 400);
      const { workerId } = await c.req.json<{ workerId: string }>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.manualAssignWorker(db, company.id, requestId, workerId);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to assign worker", 400);
    }
  }

  // 8. Unassign Worker
  public static async unassignWorker(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const requestId = c.req.param("id");
      if (!requestId) return errorResponse(c, "Request ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.unassignWorker(db, company.id, requestId);
      return successResponse(c, data, "Worker unassigned successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to unassign worker", 400);
    }
  }

  // 9. Workers Listing (My Workers)
  public static async getWorkers(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const availability = c.req.query("availability");
      const search = c.req.query("search");
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getWorkers(db, company.id, {
        availability,
        search,
      });
      return successResponse(c, data, "Enrolled workers retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve workers", 400);
    }
  }

  // 10. Enroll Worker
  public static async enrollWorker(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const { workerUserId } = await c.req.json<{ workerUserId: string }>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.enrollWorker(db, company.id, workerUserId);
      return successResponse(c, data, "Worker enrolled successfully into cooperative", 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to enroll worker", 400);
    }
  }

  // 11. Remove Worker
  public static async removeWorker(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const workerUserId = c.req.param("workerId");
      if (!workerUserId) return errorResponse(c, "Worker ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.removeWorker(db, company.id, workerUserId);
      return successResponse(c, data, "Worker removed from cooperative");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to remove worker", 400);
    }
  }

  // 12. Assignments Listing
  public static async getAssignments(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const status = c.req.query("status");
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getAssignments(db, company.id, status);
      return successResponse(c, data, "Assignments retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve assignments", 400);
    }
  }

  // 13. Active Services Listing
  public static async getActiveServices(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getActiveServices(db, company.id);
      return successResponse(c, data, "Active services retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve active services", 400);
    }
  }

  // 14. Performance Analytics
  public static async getPerformance(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getPerformance(db, company.id);
      return successResponse(c, data, "Worker performance analytics retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve performance analytics", 400);
    }
  }

  // 15. Earnings
  public static async getEarnings(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getEarnings(db, company.id);
      return successResponse(c, data, "Earnings summary retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve earnings", 400);
    }
  }

  // 16. In-App Notifications
  public static async getNotifications(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getNotifications(db, company.id);
      return successResponse(c, data, "Notifications retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve notifications", 400);
    }
  }

  public static async markNotificationRead(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Notification ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.markNotificationRead(db, company.id, id);
      return successResponse(c, data, "Notification marked as read");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update notification", 400);
    }
  }

  public static async markAllNotificationsRead(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.markAllNotificationsRead(db, company.id);
      return successResponse(c, data, "All notifications marked as read");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update notifications", 400);
    }
  }

  // 17. Settings
  public static async getSettings(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getSettings(db, company.id);
      return successResponse(c, data, "Company settings retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve settings", 400);
    }
  }

  public static async updateSettings(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const input = await c.req.json();
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.updateSettings(db, company.id, input);
      return successResponse(c, data, "Company settings updated successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to update settings", 400);
    }
  }

  // 18. Police Verification Status
  public static async getPoliceStatus(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getPoliceStatus(db, company.id);
      return successResponse(c, data, "Company police verification status retrieved");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve police status", 400);
    }
  }

  // 19. Applicants List
  public static async getApplicants(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.getApplicants(db, company.id);
      return successResponse(c, data, "Company job applicants retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve applicants", 400);
    }
  }

  // 20. Send Workers to Police
  public static async sendWorkersToPolice(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const input = await c.req.json();
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.sendWorkersToPolice(db, company.id, input);
      return successResponse(c, data, data.message, 201);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to send workers to police", 400);
    }
  }

  // 21. Hire Applicant
  public static async hireApplicant(c: Context<AppEnv>) {
    try {
      const company = CompanyController.getCompanyUser(c);
      const applicationId = c.req.param("id");
      if (!applicationId) return errorResponse(c, "Application ID is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await CompanyService.hireApplicant(db, company.id, applicationId);
      return successResponse(c, data, data.message);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to hire worker", 400);
    }
  }
}
