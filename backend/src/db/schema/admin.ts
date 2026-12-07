import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  jsonb,
  integer,
} from "drizzle-orm/pg-core";
import { users } from "./users";

// 1. System Settings & Enforcement Controls
export const systemSettings = pgTable("system_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(), // e.g. "onboarding_enforcement", "police_verification_required"
  value: boolean("value").notNull().default(true),
  label: varchar("label", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }).default("enforcement").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 2. Comprehensive Audit Logs
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  adminUserId: uuid("admin_user_id").references(() => users.id, { onDelete: "set null" }),
  adminName: varchar("admin_name", { length: 255 }).default("System Admin").notNull(),
  action: varchar("action", { length: 100 }).notNull(), // 'TOGGLE_CONTROL' | 'APPROVE_VERIFICATION' | 'REJECT_VERIFICATION' | 'CHANGE_STATUS' | 'BULK_IMPORT' | 'ROLLBACK_BATCH'
  targetType: varchar("target_type", { length: 100 }).notNull(), // 'system_control' | 'user' | 'company' | 'worker' | 'verification' | 'bulk_batch'
  targetId: varchar("target_id", { length: 255 }),
  targetName: varchar("target_name", { length: 255 }),
  oldValue: jsonb("old_value"),
  newValue: jsonb("new_value"),
  reason: text("reason").default(""),
  ipAddress: varchar("ip_address", { length: 50 }).default("127.0.0.1"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// 3. Bulk Test Importer Batches
export const bulkImportBatches = pgTable("bulk_import_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  batchNumber: varchar("batch_number", { length: 100 }).notNull().unique(), // e.g. BATCH-9041
  role: varchar("role", { length: 50 }).notNull(), // 'user' | 'company' | 'worker'
  recordCount: integer("record_count").notNull().default(0),
  onboardingBypassed: boolean("onboarding_bypassed").notNull().default(true),
  verificationBypassed: boolean("verification_bypassed").notNull().default(true),
  status: varchar("status", { length: 50 }).default("active").notNull(), // 'active' | 'rolled_back'
  importedUserIds: jsonb("imported_user_ids").$type<string[]>().default([]).notNull(),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type SystemSetting = typeof systemSettings.$inferSelect;
export type NewSystemSetting = typeof systemSettings.$inferInsert;

export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;

export type BulkImportBatch = typeof bulkImportBatches.$inferSelect;
export type NewBulkImportBatch = typeof bulkImportBatches.$inferInsert;
