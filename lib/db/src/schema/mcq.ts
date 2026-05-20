import { pgTable, text, serial, integer, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mcqCategoriesTable = pgTable("mcq_categories", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull(),
  class: integer("class").notNull(),
  board: text("board").notNull(),
  questionCount: integer("question_count").notNull().default(0),
});

export const mcqQuestionsTable = pgTable("mcq_questions", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  options: text("options").array().notNull(),
  correctIndex: integer("correct_index").notNull(),
  explanation: text("explanation"),
  subject: text("subject").notNull(),
  class: integer("class").notNull(),
  board: text("board").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mcqScoresTable = pgTable("mcq_scores", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  displayName: text("display_name"),
  subject: text("subject").notNull(),
  class: integer("class").notNull(),
  board: text("board").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  timeTakenSeconds: integer("time_taken_seconds").notNull(),
  percentage: real("percentage").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMcqCategorySchema = createInsertSchema(mcqCategoriesTable).omit({ id: true });
export const insertMcqQuestionSchema = createInsertSchema(mcqQuestionsTable).omit({ id: true, createdAt: true });
export const insertMcqScoreSchema = createInsertSchema(mcqScoresTable).omit({ id: true, createdAt: true });

export type InsertMcqCategory = z.infer<typeof insertMcqCategorySchema>;
export type InsertMcqQuestion = z.infer<typeof insertMcqQuestionSchema>;
export type InsertMcqScore = z.infer<typeof insertMcqScoreSchema>;
export type McqCategory = typeof mcqCategoriesTable.$inferSelect;
export type McqQuestion = typeof mcqQuestionsTable.$inferSelect;
export type McqScore = typeof mcqScoresTable.$inferSelect;
