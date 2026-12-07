import { pgTable, uuid, varchar, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

export const userBlockHistory = pgTable("user_block_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  action: varchar("action", { length: 50 }).notNull(), // 'BLOCKED' | 'UNBLOCKED' | 'AUTO_UNBLOCKED'
  blockType: varchar("block_type", { length: 50 }), // 'temporary' | 'permanent'
  reason: text("reason").default(""),
  blockedAt: timestamp("blocked_at", { withTimezone: true }),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }),
  blockedBy: varchar("blocked_by", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type UserBlockHistory = typeof userBlockHistory.$inferSelect;
export type NewUserBlockHistory = typeof userBlockHistory.$inferInsert;
