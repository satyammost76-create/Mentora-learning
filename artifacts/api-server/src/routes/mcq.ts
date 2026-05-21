import { Router, type IRouter } from "express";
import { db, mcqCategoriesTable, mcqQuestionsTable, mcqScoresTable, userCreditsTable } from "@workspace/db";
import { eq, and, desc, avg, max, sum, count, type SQL } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  ListMcqQuestionsQueryParams,
  SubmitMcqScoreBody,
  ListMcqCategoriesResponse,
  ListMcqQuestionsResponse,
  GetMcqStatsResponse,
} from "@workspace/api-zod";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/mcq/categories", async (_req, res): Promise<void> => {
  const categories = await db
    .select()
    .from(mcqCategoriesTable)
    .orderBy(mcqCategoriesTable.class, mcqCategoriesTable.subject);
  res.json(ListMcqCategoriesResponse.parse(categories));
});

router.get("/mcq/questions", async (req, res): Promise<void> => {
  const query = ListMcqQuestionsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions: SQL[] = [];
  if (query.data.subject) conditions.push(eq(mcqQuestionsTable.subject, query.data.subject));
  if (query.data.class) conditions.push(eq(mcqQuestionsTable.class, Number(query.data.class)));
  if (query.data.board) conditions.push(eq(mcqQuestionsTable.board, query.data.board));

  const limit = query.data.limit ? Number(query.data.limit) : 10;

  const questions = await db
    .select()
    .from(mcqQuestionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit)
    .orderBy(sql`RANDOM()`);

  res.json(ListMcqQuestionsResponse.parse(questions));
});

router.get("/mcq/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      userId: mcqScoresTable.userId,
      displayName: sql<string | null>`MAX(${mcqScoresTable.displayName})`,
      bestScore: sql<number>`MAX(${mcqScoresTable.percentage})`,
      averageScore: sql<number>`AVG(${mcqScoresTable.percentage})`,
      totalQuizzes: sql<number>`COUNT(*)::int`,
      totalCorrect: sql<number>`SUM(${mcqScoresTable.correctAnswers})::int`,
      totalQuestions: sql<number>`SUM(${mcqScoresTable.totalQuestions})::int`,
    })
    .from(mcqScoresTable)
    .where(sql`${mcqScoresTable.userId} IS NOT NULL`)
    .groupBy(mcqScoresTable.userId)
    .orderBy(sql`MAX(${mcqScoresTable.percentage}) DESC`)
    .limit(20);

  const leaderboard = rows.map((row, index) => ({
    userId: row.userId!,
    displayName: row.displayName ?? null,
    bestScore: Number(row.bestScore),
    averageScore: Number(row.averageScore),
    totalQuizzes: row.totalQuizzes,
    totalCorrect: row.totalCorrect,
    totalQuestions: row.totalQuestions,
    rank: index + 1,
  }));

  res.json(leaderboard);
});

router.get("/mcq/scores", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);

  const scores = await db
    .select()
    .from(mcqScoresTable)
    .where(userId ? eq(mcqScoresTable.userId, userId) : undefined)
    .orderBy(desc(mcqScoresTable.createdAt))
    .limit(20);

  res.json(scores);
});

router.post("/mcq/scores", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  const parsed = SubmitMcqScoreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const percentage = (parsed.data.correctAnswers / parsed.data.totalQuestions) * 100;

  const [score] = await db
    .insert(mcqScoresTable)
    .values({
      ...parsed.data,
      percentage,
      userId: userId ?? null,
      displayName: parsed.data.displayName ?? null,
    })
    .returning();

  if (userId) {
    const existing = await db.select().from(userCreditsTable).where(eq(userCreditsTable.userId, userId));
    if (existing.length === 0) {
      await db.insert(userCreditsTable).values({ userId, credits: 19 });
    } else if (existing[0].credits >= 1) {
      await db.update(userCreditsTable).set({ credits: sql`credits - 1`, updatedAt: new Date() }).where(eq(userCreditsTable.userId, userId));
    }
  }

  res.status(201).json(score);
});

router.get("/mcq/scores/stats", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  const whereClause = userId ? eq(mcqScoresTable.userId, userId) : undefined;

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(mcqScoresTable)
    .where(whereClause);

  const aggResult = await db
    .select({
      avgScore: avg(mcqScoresTable.percentage),
      bestScore: max(mcqScoresTable.percentage),
    })
    .from(mcqScoresTable)
    .where(whereClause);

  const recentScores = await db
    .select()
    .from(mcqScoresTable)
    .where(whereClause)
    .orderBy(desc(mcqScoresTable.createdAt))
    .limit(10);

  const totalQuizzes = countResult[0]?.count ?? 0;
  const averageScore = parseFloat(aggResult[0]?.avgScore ?? "0");
  const bestScore = Number(aggResult[0]?.bestScore ?? 0);

  res.json(
    GetMcqStatsResponse.parse({
      totalQuizzes,
      averageScore,
      bestScore,
      recentScores,
    })
  );
});

export default router;
