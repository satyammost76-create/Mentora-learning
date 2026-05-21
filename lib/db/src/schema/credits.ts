import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";

export const userCreditsTable = pgTable("user_credits", {
  userId: text("user_id").primaryKey(),
  credits: integer("credits").notNull().default(20),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UserCredits = typeof userCreditsTable.$inferSelect;
