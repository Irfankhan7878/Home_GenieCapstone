import { pgTable, uuid, varchar, text, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { users } from "./users";

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Representative {
  name: string;
  designation: string;
  phone?: string;
  email?: string;
}

// 1. Normal User Profiles
export const userProfiles = pgTable("user_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  address: jsonb("address").$type<Address>().notNull(),
  profilePictureUrl: text("profile_picture_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 2. Worker Profiles
export const workerProfiles = pgTable("worker_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  profession: varchar("profession", { length: 100 }).notNull(),
  dateOfBirth: varchar("date_of_birth", { length: 20 }).notNull(),
  gender: varchar("gender", { length: 30 }).notNull(),
  profile: text("profile").notNull(),
  experience: integer("experience").notNull(),
  serviceRadius: integer("service_radius").notNull(), // in kilometers
  address: jsonb("address").$type<Address>().notNull(),
  profilePictureUrl: text("profile_picture_url"),
  faceEmbedding: jsonb("face_embedding").$type<number[]>(),
  facePhotoUrl: text("face_photo_url"),
  faceRegisteredAt: timestamp("face_registered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 3. Company Profiles
export const companyProfiles = pgTable("company_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  organizationName: varchar("organization_name", { length: 255 }).notNull(),
  companyLogoUrl: text("company_logo_url"),
  organizationType: varchar("organization_type", { length: 100 }).notNull(),
  companyDescription: text("company_description"),
  website: varchar("website", { length: 255 }),
  businessEmail: varchar("business_email", { length: 255 }).notNull(),
  businessPhone: varchar("business_phone", { length: 50 }).notNull(),
  representative: jsonb("representative").$type<Representative>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 4. Company Locations (Multiple locations per company)
export const companyLocations = pgTable("company_locations", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyProfileId: uuid("company_profile_id")
    .notNull()
    .references(() => companyProfiles.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 100 }).notNull(), // e.g. "Head Office", "Regional Branch"
  address: jsonb("address").$type<Address>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type UserProfile = typeof userProfiles.$inferSelect;
export type NewUserProfile = typeof userProfiles.$inferInsert;

export type WorkerProfile = typeof workerProfiles.$inferSelect;
export type NewWorkerProfile = typeof workerProfiles.$inferInsert;

export type CompanyProfile = typeof companyProfiles.$inferSelect;
export type NewCompanyProfile = typeof companyProfiles.$inferInsert;

export type CompanyLocation = typeof companyLocations.$inferSelect;
export type NewCompanyLocation = typeof companyLocations.$inferInsert;
