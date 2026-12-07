import { Context } from "hono";
import { getDb } from "../../db";
import { AdminService } from "./admin.service";
import { successResponse, errorResponse } from "../../utils/response";

export class AdminController {
  static async getOverview(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const data = await AdminService.getOverviewMetrics(db);
      return successResponse(c, data, "Admin overview metrics retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getSettings(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const data = await AdminService.getSystemSettings(db);
      return successResponse(c, data, "System settings retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async updateSetting(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const currentUser = c.get("user");
      const body = await c.req.json();
      const updated = await AdminService.updateSystemSetting(
        db,
        body.key,
        body.value,
        body.reason,
        currentUser
      );
      return successResponse(c, updated, `System setting '${body.key}' updated successfully`);
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getUsers(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const search = c.req.query("search");
      const role = c.req.query("role");
      const status = c.req.query("status");
      const usersList = await AdminService.getUsers(db, { search, role, status });
      return successResponse(c, usersList, "Users retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async updateUserStatus(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const userId = c.req.param("id") || "";
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.updateUserStatus(
        db,
        userId,
        body.status,
        body.reason,
        currentUser
      );
      return successResponse(c, result, "User status updated");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async blockUser(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const userId = c.req.param("id") || "";
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.blockUser(
        db,
        userId,
        body,
        currentUser
      );
      return successResponse(c, result, "User account blocked successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async unblockUser(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const userId = c.req.param("id") || "";
      const currentUser = c.get("user");
      const result = await AdminService.unblockUser(
        db,
        userId,
        currentUser
      );
      return successResponse(c, result, "User account unblocked successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getUserBlockHistory(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const userId = c.req.param("id") || "";
      const history = await AdminService.getUserBlockHistory(db, userId);
      return successResponse(c, history, "User block history retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getEarnings(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const earnings = await AdminService.getEarnings(db);
      return successResponse(c, earnings, "Earnings data retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getReports(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const reports = await AdminService.getReports(db);
      return successResponse(c, reports, "Reports and analytics retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getCompanies(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const search = c.req.query("search");
      const companies = await AdminService.getCompanies(db, search);
      return successResponse(c, companies, "Companies retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async updateCompanyStatus(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const companyId = c.req.param("id") || "";
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.updateCompanyStatus(
        db,
        companyId,
        body.status,
        body.reason,
        currentUser
      );
      return successResponse(c, result, "Company status updated");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getWorkers(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const search = c.req.query("search");
      const workers = await AdminService.getWorkers(db, search);
      return successResponse(c, workers, "Workers retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async updateWorkerStatus(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const workerId = c.req.param("id") || "";
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.updateWorkerStatus(
        db,
        workerId,
        body.status,
        body.reason,
        currentUser
      );
      return successResponse(c, result, "Worker status updated");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getVerificationQueue(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const queue = await AdminService.getVerificationQueue(db);
      return successResponse(c, queue, "Verification queue retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async processVerification(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.processVerificationRequest(
        db,
        body.type,
        body.requestId,
        body.action,
        body.rejectionReason,
        currentUser
      );
      return successResponse(c, result, `Verification request ${body.action}d`);
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getBookings(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const search = c.req.query("search");
      const status = c.req.query("status");
      const category = c.req.query("category");
      const limit = c.req.query("limit") ? parseInt(c.req.query("limit")!) : 200;
      const list = await AdminService.getBookings(db, { search, status, category, limit });
      return successResponse(c, list, "Bookings retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getDemandStats(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const stats = await AdminService.getDemandForecastingStats(db);
      return successResponse(c, stats, "Demand forecasting telemetry retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async createMassBookings(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.createMassBookings(db, body, currentUser);
      return successResponse(c, result, "Mass bookings generated successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async ingestCsvBookings(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.ingestCsvBookings(db, body.bookings || [], currentUser);
      return successResponse(c, result, "CSV bookings imported successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async deleteBooking(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const id = c.req.param("id") || "";
      const currentUser = c.get("user");
      const result = await AdminService.deleteBooking(db, id, currentUser);
      return successResponse(c, result, "Booking deleted successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async clearTestBookings(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const currentUser = c.get("user");
      const result = await AdminService.clearTestBookings(db, currentUser);
      return successResponse(c, result, "Test bookings purged successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async bulkImport(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const currentUser = c.get("user");
      const body = await c.req.json();
      const result = await AdminService.createBulkImport(db, body, currentUser);
      return successResponse(c, result, "Bulk test import created successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getBulkBatches(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const batches = await AdminService.getBulkImportBatches(db);
      return successResponse(c, batches, "Bulk import batches retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async rollbackBatch(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const batchId = c.req.param("id") || "";
      const currentUser = c.get("user");
      const result = await AdminService.rollbackBulkBatch(db, batchId, currentUser);
      return successResponse(c, result, "Batch rolled back successfully");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }

  static async getAuditLogs(c: Context) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const logs = await AdminService.getAuditLogs(db);
      return successResponse(c, logs, "Audit logs retrieved");
    } catch (err: any) {
      return errorResponse(c, err.message, 500);
    }
  }
}
