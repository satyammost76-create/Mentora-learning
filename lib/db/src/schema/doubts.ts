import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const doubtsTable = pgTable("doubts", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  language: text("language").notNull().default("hindi"),
  subject: text("subject"),
  class: integer("class"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDoubtSchema = createInsertSchema(doubtsTable).omit({ id: true, createdAt: true });
export type InsertDoubt = z.infer<typeof insertDoubtSchema>;
export type Doubt = typeof doubtsTable.$inferSelect;
