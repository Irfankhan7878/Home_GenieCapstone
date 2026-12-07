import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { services, bookings } from "./dashboard";

// 1. Worker Custom Services / Skills Offered
export const workerServices = pgTable("worker_services", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerId: uuid("worker_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  serviceId: uuid("service_id").references(() => services.id, { onDelete: "set null" }),
  title: varchar("title", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  description: text("description").notNull(),
  hourlyRate: integer("hourly_rate").notNull(), // in INR
  durationMinutes: integer("duration_minutes").default(60).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 2. Worker Availability Rules & Schedule
export const workerAvailability = pgTable("worker_availability", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerId: uuid("worker_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  isAvailableManual: boolean("is_available_manual").default(true).notNull(),
  autoShiftEnabled: boolean("auto_shift_enabled").default(true).notNull(),
  shiftStart: varchar("shift_start", { length: 10 }).default("10:00").notNull(), // 10:00 AM (24h format)
  shiftEnd: varchar("shift_end", { length: 10 }).default("22:00").notNull(), // 10:00 PM (24h format)
  workingDays: jsonb("working_days")
    .$type<string[]>()
    .default(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"])
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 3. Worker Uploaded Verification Documents
export const workerDocuments = pgTable("worker_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerId: uuid("worker_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  documentType: varchar("document_type", { length: 50 }).notNull(), // aadhaar, pan, skill_certificate, experience_letter, trade_license
  documentNumber: varchar("document_number", { length: 100 }).notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileUrl: text("file_url").notNull(),
  verificationStatus: varchar("verification_status", { length: 50 }).default("pending").notNull(), // pending, under_review, approved, rejected
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 4. Worker Overall Verification Lifecycle
export const workerVerifications = pgTable("worker_verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerId: uuid("worker_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, under_review, approved, rejected
  notes: text("notes"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 5. Worker Withdrawals / Payout Requests
export const workerWithdrawals = pgTable("worker_withdrawals", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerId: uuid("worker_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  amount: integer("amount").notNull(), // in INR
  payoutMethod: varchar("payout_method", { length: 50 }).notNull(), // upi, bank_transfer
  payoutDetails: jsonb("payout_details").notNull(), // e.g. { upiId: "..." } or { accountNumber, ifsc, bankName }
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, processing, completed, rejected
  referenceId: varchar("reference_id", { length: 100 }),
  rejectionReason: text("rejection_reason"),
  requestedAt: timestamp("requested_at", { withTimezone: true }).defaultNow().notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
});

// 6. Worker Specific Settings & Preferences
export const workerSettings = pgTable("worker_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerId: uuid("worker_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  emailNotifications: boolean("email_notifications").default(true).notNull(),
  pushNotifications: boolean("push_notifications").default(true).notNull(),
  smsNotifications: boolean("sms_notifications").default(true).notNull(),
  autoAcceptJobs: boolean("auto_accept_jobs").default(false).notNull(),
  instantBooking: boolean("instant_booking").default(true).notNull(),
  preferredLanguage: varchar("preferred_language", { length: 20 }).default("en").notNull(),
  maxRadiusKm: integer("max_radius_km").default(15).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 7. Worker Biometric Face Verifications (Signup, Location Arrival, Presence)
export const workerFaceVerifications = pgTable("worker_face_verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerId: uuid("worker_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
  verificationType: varchar("verification_type", { length: 50 }).notNull(), // signup, location_arrival, profile_update
  similarityScore: integer("similarity_score"), // 0 - 100 percentage
  isVerified: boolean("is_verified").default(false).notNull(),
  arrivalPhotoUrl: text("arrival_photo_url"),
  registeredPhotoUrl: text("registered_photo_url"),
  latitude: varchar("latitude", { length: 50 }),
  longitude: varchar("longitude", { length: 50 }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type WorkerService = typeof workerServices.$inferSelect;
export type NewWorkerService = typeof workerServices.$inferInsert;

export type WorkerAvailability = typeof workerAvailability.$inferSelect;
export type NewWorkerAvailability = typeof workerAvailability.$inferInsert;

export type WorkerDocument = typeof workerDocuments.$inferSelect;
export type NewWorkerDocument = typeof workerDocuments.$inferInsert;

export type WorkerVerification = typeof workerVerifications.$inferSelect;
export type NewWorkerVerification = typeof workerVerifications.$inferInsert;

export type WorkerWithdrawal = typeof workerWithdrawals.$inferSelect;
export type NewWorkerWithdrawal = typeof workerWithdrawals.$inferInsert;

export type WorkerSetting = typeof workerSettings.$inferSelect;
export type NewWorkerSetting = typeof workerSettings.$inferInsert;

export type WorkerFaceVerification = typeof workerFaceVerifications.$inferSelect;
export type NewWorkerFaceVerification = typeof workerFaceVerifications.$inferInsert;
