import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export interface PoliceDocument {
  id: string;
  title: string;
  type: string;
  status: string;
  filename: string;
  date?: string;
  url?: string;
}

export interface AuthorizedRepresentative {
  name: string;
  designation: string;
  phone?: string;
  email?: string;
}

// 1. Company Police Verification Requests
export const companyVerifications = pgTable("company_verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  referenceNumber: varchar("reference_number", { length: 50 }).notNull().unique(), // e.g. CR-2041
  companyUserId: uuid("company_user_id").references(() => users.id, { onDelete: "cascade" }),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  cin: varchar("cin", { length: 100 }).notNull(), // Registration number or Corporate ID
  companyType: varchar("company_type", { length: 100 }).notNull(),
  registrationDate: varchar("registration_date", { length: 50 }),
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 100 }).notNull(),
  contactEmail: varchar("contact_email", { length: 255 }).notNull(),
  contactPhone: varchar("contact_phone", { length: 50 }).notNull(),
  authorizedPerson: jsonb("authorized_person").$type<AuthorizedRepresentative>(),
  requestDate: varchar("request_date", { length: 50 }).notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, approved, rejected
  policeStation: varchar("police_station", { length: 255 }).default("Central Police Station, Sector 22, Chandigarh").notNull(),
  stationDistrict: varchar("station_district", { length: 255 }).default("Chandigarh Central Division").notNull(),
  remarks: text("remarks").default(""),
  rejectionReason: text("rejection_reason").default(""),
  verifiedAt: varchar("verified_at", { length: 50 }),
  documents: jsonb("documents").$type<PoliceDocument[]>().default([]).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 2. Worker Applications to Companies
export const workerApplications = pgTable("worker_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  workerUserId: uuid("worker_user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  companyUserId: uuid("company_user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  jobRole: varchar("job_role", { length: 100 }).notNull(),
  coverNote: text("cover_note"),
  status: varchar("status", { length: 50 }).default("applied").notNull(), 
  // 'applied' | 'under_police_verification' | 'police_verified' | 'police_rejected' | 'hired' | 'rejected'
  batchOrderId: varchar("batch_order_id", { length: 50 }), // e.g. ORD-8821
  policeRequestId: varchar("police_request_id", { length: 50 }), // e.g. WR-1024
  appliedAt: timestamp("applied_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 3. Worker Police Verification Requests (dispatched in batch orders by companies)
export const policeWorkerVerifications = pgTable("police_worker_verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  referenceNumber: varchar("reference_number", { length: 50 }).notNull().unique(), // e.g. WR-1024
  batchOrderId: varchar("batch_order_id", { length: 50 }).notNull(), // e.g. ORD-8821
  companyUserId: uuid("company_user_id").references(() => users.id, { onDelete: "cascade" }),
  workerUserId: uuid("worker_user_id").references(() => users.id, { onDelete: "cascade" }),
  applicationId: uuid("application_id").references(() => workerApplications.id, { onDelete: "set null" }),
  workerName: varchar("worker_name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }).notNull(),
  dob: varchar("dob", { length: 50 }),
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 100 }).notNull(),
  idType: varchar("id_type", { length: 100 }).default("Aadhaar Card").notNull(),
  maskedIdNumber: varchar("masked_id_number", { length: 100 }).notNull(),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  companyLocation: varchar("company_location", { length: 255 }).notNull(),
  jobRole: varchar("job_role", { length: 100 }).notNull(),
  jobType: varchar("job_type", { length: 150 }).default("Commercial Workforce Contract"),
  requestDate: varchar("request_date", { length: 50 }).notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, approved, rejected
  policeStation: varchar("police_station", { length: 255 }).default("Central Police Station, Sector 22, Chandigarh").notNull(),
  stationDistrict: varchar("station_district", { length: 255 }).default("Chandigarh Central Division").notNull(),
  remarks: text("remarks").default(""),
  rejectionReason: text("rejection_reason").default(""),
  verifiedAt: varchar("verified_at", { length: 50 }),
  documents: jsonb("documents").$type<PoliceDocument[]>().default([]).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type CompanyVerification = typeof companyVerifications.$inferSelect;
export type NewCompanyVerification = typeof companyVerifications.$inferInsert;

export type WorkerApplication = typeof workerApplications.$inferSelect;
export type NewWorkerApplication = typeof workerApplications.$inferInsert;

export type PoliceWorkerVerification = typeof policeWorkerVerifications.$inferSelect;
export type NewPoliceWorkerVerification = typeof policeWorkerVerifications.$inferInsert;
