import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  unique,
} from "drizzle-orm/pg-core";
import { users } from "./users";

// 1. Company Enrolled Workers
export const companyWorkers = pgTable(
  "company_workers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyUserId: uuid("company_user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    workerUserId: uuid("worker_user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    status: varchar("status", { length: 50 }).default("active").notNull(), // active, inactive, suspended
    enrolledAt: timestamp("enrolled_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    companyWorkerUnique: unique("company_worker_unique").on(
      table.companyUserId,
      table.workerUserId
    ),
  })
);

// 2. Company Activity Log (Feed for cooperative dashboard)
export const companyActivityLog = pgTable("company_activity_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyUserId: uuid("company_user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  type: varchar("type", { length: 50 }).notNull(), // request_received, worker_assigned, auto_dispatched, service_started, service_completed, payment_received
  message: text("message").notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// 3. Company Settings & Dispatch Rules
export const companySettings = pgTable("company_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyUserId: uuid("company_user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  autoAssignEnabled: boolean("auto_assign_enabled").default(true).notNull(),
  emailNotifications: boolean("email_notifications").default(true).notNull(),
  pushNotifications: boolean("push_notifications").default(true).notNull(),
  smsNotifications: boolean("sms_notifications").default(false).notNull(),
  preferredLanguage: varchar("preferred_language", { length: 20 }).default("en").notNull(),
  serviceRadiusKm: integer("service_radius_km").default(25).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type CompanyWorker = typeof companyWorkers.$inferSelect;
export type NewCompanyWorker = typeof companyWorkers.$inferInsert;

export type CompanyActivityLog = typeof companyActivityLog.$inferSelect;
export type NewCompanyActivityLog = typeof companyActivityLog.$inferInsert;

export type CompanySetting = typeof companySettings.$inferSelect;
export type NewCompanySetting = typeof companySettings.$inferInsert;
