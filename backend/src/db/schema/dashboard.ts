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
import { workerProfiles, companyProfiles, Address } from "./profiles";

// 1. Marketplace Services Catalog
export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(), // e.g. electrician, plumber, carpenter, cleaning
  description: text("description").notNull(),
  basePrice: integer("base_price").notNull(), // in INR
  durationMinutes: integer("duration_minutes").default(60).notNull(),
  iconUrl: text("icon_url"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 2. Bookings (Service Orders)
export const bookings = pgTable("bookings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  workerId: uuid("worker_id").references(() => users.id, { onDelete: "set null" }), // assigned worker
  companyId: uuid("company_id").references(() => users.id, { onDelete: "set null" }), // handling cooperative/company
  serviceId: uuid("service_id")
    .references(() => services.id, { onDelete: "cascade" })
    .notNull(),
  requestNumber: varchar("request_number", { length: 30 }), // e.g. "KMK1024"
  urgency: varchar("urgency", { length: 20 }).default("normal").notNull(), // normal, emergency
  addressLabel: varchar("address_label", { length: 255 }), // e.g. "Sector 22, Chandigarh"
  bookingDate: varchar("booking_date", { length: 20 }).notNull(), // YYYY-MM-DD
  timeSlot: varchar("time_slot", { length: 50 }).notNull(), // e.g. "10:00 AM - 12:00 PM"
  address: jsonb("address").$type<Address>().notNull(),
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, assigned, confirmed, in_progress, completed, cancelled
  totalAmount: integer("total_amount").notNull(),
  workerCompleted: boolean("worker_completed").default(false).notNull(),
  userCompleted: boolean("user_completed").default(false).notNull(),
  workerCompletedAt: timestamp("worker_completed_at", { withTimezone: true }),
  userCompletedAt: timestamp("user_completed_at", { withTimezone: true }),
  workerArrived: boolean("worker_arrived").default(false).notNull(),
  workerArrivedAt: timestamp("worker_arrived_at", { withTimezone: true }),
  arrivalPhotoUrl: text("arrival_photo_url"),
  arrivalFaceMatchScore: integer("arrival_face_match_score"),
  arrivalVerifiedAt: timestamp("arrival_verified_at", { withTimezone: true }),
  arrivalNotes: text("arrival_notes"),
  escrowStatus: varchar("escrow_status", { length: 50 }).default("none").notNull(), // none, held, released, refunded
  escrowAmount: integer("escrow_amount").default(0),
  escrowReleasedAt: timestamp("escrow_released_at", { withTimezone: true }),
  notes: text("notes"),
  cancellationReason: text("cancellation_reason"),
  declinedWorkerIds: jsonb("declined_worker_ids").$type<string[]>().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 3. Saved Workers (Favorites/Bookmarks)
export const savedWorkers = pgTable(
  "saved_workers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    workerProfileId: uuid("worker_profile_id")
      .references(() => workerProfiles.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userWorkerUnique: unique("user_worker_unique").on(table.userId, table.workerProfileId),
  })
);

// 3b. Saved Companies (Favorites/Bookmarks)
export const savedCompanies = pgTable(
  "saved_companies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    companyProfileId: uuid("company_profile_id")
      .references(() => companyProfiles.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userCompanyUnique: unique("user_company_unique").on(table.userId, table.companyProfileId),
  })
);

// 4. Messages (In-app Chat between Users & Workers)
export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  senderId: uuid("sender_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  receiverId: uuid("receiver_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// 5. Payments & Billing
export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  bookingId: uuid("booking_id")
    .references(() => bookings.id, { onDelete: "cascade" })
    .notNull(),
  amount: integer("amount").notNull(),
  currency: varchar("currency", { length: 10 }).default("INR").notNull(),
  paymentMethod: varchar("payment_method", { length: 50 }).notNull(), // upi, card, netbanking, cash
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, escrow_held, released, successful, failed, refunded
  escrowStatus: varchar("escrow_status", { length: 50 }).default("none").notNull(), // none, held, released, refunded
  releasedToCompanyId: uuid("released_to_company_id").references(() => users.id, { onDelete: "set null" }),
  releasedAt: timestamp("released_at", { withTimezone: true }),
  transactionId: varchar("transaction_id", { length: 100 }),
  invoiceUrl: text("invoice_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 6. Reviews & Ratings
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    workerProfileId: uuid("worker_profile_id")
      .references(() => workerProfiles.id, { onDelete: "cascade" }),
    companyProfileId: uuid("company_profile_id")
      .references(() => companyProfiles.id, { onDelete: "cascade" }),
    bookingId: uuid("booking_id")
      .references(() => bookings.id, { onDelete: "cascade" })
      .notNull(),
    targetType: text("target_type").notNull().default("worker"), // 'worker' or 'company'
    rating: integer("rating").notNull(), // 1 to 5 stars
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userBookingUnique: unique("user_booking_review_unique").on(table.userId, table.bookingId, table.targetType),
  })
);

// 7. User Settings (Preferences)
export const userSettings = pgTable("user_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  emailNotifications: boolean("email_notifications").default(true).notNull(),
  pushNotifications: boolean("push_notifications").default(true).notNull(),
  smsNotifications: boolean("sms_notifications").default(true).notNull(),
  preferredLanguage: varchar("preferred_language", { length: 20 }).default("en").notNull(),
  theme: varchar("theme", { length: 20 }).default("light").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 8. Support Tickets (Help & Support)
export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(), // booking_issue, payment_issue, worker_behavior, technical, general
  message: text("message").notNull(),
  status: varchar("status", { length: 50 }).default("open").notNull(), // open, in_progress, resolved, closed
  priority: varchar("priority", { length: 20 }).default("medium").notNull(), // low, medium, high, urgent
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 9. In-app Notifications
export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // booking, payment, message, system, offer
  isRead: boolean("is_read").default(false).notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Service = typeof services.$inferSelect;
export type NewService = typeof services.$inferInsert;

export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;

export type SavedWorker = typeof savedWorkers.$inferSelect;
export type NewSavedWorker = typeof savedWorkers.$inferInsert;

export type SavedCompany = typeof savedCompanies.$inferSelect;
export type NewSavedCompany = typeof savedCompanies.$inferInsert;

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;

export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;

export type UserSetting = typeof userSettings.$inferSelect;
export type NewUserSetting = typeof userSettings.$inferInsert;

export type SupportTicket = typeof supportTickets.$inferSelect;
export type NewSupportTicket = typeof supportTickets.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
