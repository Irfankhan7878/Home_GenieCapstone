import { z } from "zod";

export const updateControlSchema = z.object({
  key: z.string().min(1, "Setting key is required"),
  value: z.boolean(),
  reason: z.string().optional().default("Toggled control settings"),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(["active", "suspended", "deactivated", "blocked"]),
  reason: z.string().optional().default(""),
});

export const blockUserSchema = z.object({
  duration: z.enum(["1_day", "3_days", "7_days", "30_days", "custom", "permanent"]),
  customDate: z.string().optional(),
  reason: z.string().min(1, "Reason for block is required"),
});

export const updateCompanyStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "suspended"]),
  reason: z.string().optional().default(""),
});

export const updateWorkerStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "suspended"]),
  reason: z.string().optional().default(""),
});

export const processVerificationSchema = z.object({
  type: z.enum(["company", "worker"]),
  requestId: z.string().min(1, "Request ID is required"),
  action: z.enum(["approve", "reject"]),
  rejectionReason: z.string().optional().default(""),
});

export const bulkImportSchema = z.object({
  role: z.enum(["user", "worker", "company"]),
  count: z.number().int().min(1).max(100).optional().default(5),
  records: z.array(z.record(z.any())).optional().default([]),
  onboardingCompleted: z.boolean().optional(),
  onboardingBypassed: z.boolean().optional().default(true),
  policeVerified: z.boolean().optional(),
  verificationBypassed: z.boolean().optional().default(true),
});

export const massBookingSchema = z.object({
  count: z.number().int().min(1).max(500).optional().default(10),
  category: z.string().optional().default("all"),
  city: z.string().optional().default("all"),
  dateMode: z.enum(["historical", "current", "future", "custom"]).optional().default("historical"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  urgency: z.enum(["mixed", "normal", "emergency"]).optional().default("mixed"),
  status: z.enum(["realistic_mix", "completed", "confirmed", "pending", "in_progress", "cancelled"]).optional().default("realistic_mix"),
  minAmount: z.number().optional(),
  maxAmount: z.number().optional(),
});

export const csvBookingImportSchema = z.object({
  bookings: z.array(
    z.object({
      service_category: z.string().optional(),
      category: z.string().optional(),
      title: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      postal_code: z.string().optional(),
      booking_date: z.string().optional(),
      time_slot: z.string().optional(),
      urgency: z.string().optional(),
      status: z.string().optional(),
      total_amount: z.union([z.number(), z.string()]).optional(),
      notes: z.string().optional(),
    })
  ).min(1, "At least one booking record is required in CSV payload"),
});

