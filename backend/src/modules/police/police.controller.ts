import { Context } from "hono";
import { AppEnv } from "../../types/env";
import { getDb } from "../../db";
import { PoliceService } from "./police.service";
import { successResponse, errorResponse } from "../../utils/response";
import { ApproveVerificationInput, RejectVerificationInput } from "./police.schema";

export class PoliceController {
  // 1. Live Stats
  public static async getStats(c: Context<AppEnv>) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const data = await PoliceService.getStats(db);
      return successResponse(c, data, "Police dashboard metrics retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve statistics", 400);
    }
  }

  // 2. Worker Queue
  public static async getWorkerRequests(c: Context<AppEnv>) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const status = c.req.query("status");
      const search = c.req.query("search");
      const batchOrderId = c.req.query("batchOrderId");
      const data = await PoliceService.getWorkerRequests(db, { status, search, batchOrderId });
      return successResponse(c, data, "Worker verification requests retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve worker requests", 400);
    }
  }

  // 3. Worker Request Details
  public static async getWorkerRequestById(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Request identifier is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await PoliceService.getWorkerRequestById(db, id);
      return successResponse(c, data, "Worker verification details retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve request details", 404);
    }
  }

  // 4. Approve Worker Request
  public static async approveWorkerRequest(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Request identifier is required", 400);
      const body = await c.req.json<ApproveVerificationInput>().catch(() => ({ remarks: "" }));
      const db = getDb(c.env.DATABASE_URL);
      const data = await PoliceService.approveWorkerRequest(db, id, body.remarks);
      return successResponse(c, data, `Worker Request ${id} approved & cleared successfully`);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to approve worker request", 400);
    }
  }

  // 5. Reject Worker Request
  public static async rejectWorkerRequest(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Request identifier is required", 400);
      const body = await c.req.json<RejectVerificationInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await PoliceService.rejectWorkerRequest(db, id, body.reason, body.remarks);
      return successResponse(c, data, `Worker Request ${id} rejected`);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to reject worker request", 400);
    }
  }

  // 6. Company Queue
  public static async getCompanyRequests(c: Context<AppEnv>) {
    try {
      const db = getDb(c.env.DATABASE_URL);
      const status = c.req.query("status");
      const search = c.req.query("search");
      const data = await PoliceService.getCompanyRequests(db, { status, search });
      return successResponse(c, data, "Company verification requests retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve company requests", 400);
    }
  }

  // 7. Company Request Details
  public static async getCompanyRequestById(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Request identifier is required", 400);
      const db = getDb(c.env.DATABASE_URL);
      const data = await PoliceService.getCompanyRequestById(db, id);
      return successResponse(c, data, "Company verification details retrieved successfully");
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to retrieve company details", 404);
    }
  }

  // 8. Approve Company Request
  public static async approveCompanyRequest(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Request identifier is required", 400);
      const body = await c.req.json<ApproveVerificationInput>().catch(() => ({ remarks: "" }));
      const db = getDb(c.env.DATABASE_URL);
      const data = await PoliceService.approveCompanyRequest(db, id, body.remarks);
      return successResponse(c, data, `Company Request ${id} approved & cleared successfully`);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to approve company request", 400);
    }
  }

  // 9. Reject Company Request
  public static async rejectCompanyRequest(c: Context<AppEnv>) {
    try {
      const id = c.req.param("id");
      if (!id) return errorResponse(c, "Request identifier is required", 400);
      const body = await c.req.json<RejectVerificationInput>();
      const db = getDb(c.env.DATABASE_URL);
      const data = await PoliceService.rejectCompanyRequest(db, id, body.reason, body.remarks);
      return successResponse(c, data, `Company Request ${id} rejected`);
    } catch (err: unknown) {
      return errorResponse(c, err instanceof Error ? err.message : "Failed to reject company request", 400);
    }
  }
}
