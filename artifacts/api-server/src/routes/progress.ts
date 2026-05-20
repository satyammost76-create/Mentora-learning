import { Router, type IRouter } from "express";
import { db, mcqCategoriesTable, mcqScoresTable, doubtsTable, notesTable } from "@workspace/db";
import { eq, and, max, avg, count, sql } from "drizzle-orm";
import { getAuth } from "@clerk/express";

const router: IRouter = Router();

router.get("/progress", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);

  // 1. All known subject/class/board combos from MCQ categories
  const categories = await db
    .select()
    .from(mcqCategoriesTable)
    .orderBy(mcqCategoriesTable.class, mcqCategoriesTable.subject);

  // 2. Notes count per subject/class/board
  const notesCounts = await db
    .select({
      subject: notesTable.subject,
      class: notesTable.class,
      board: notesTable.board,
      count: sql<number>`count(*)::int`,
    })
    .from(notesTable)
    .groupBy(notesTable.subject, notesTable.class, notesTable.board);

  // 3. MCQ stats per subject/class/board for this user
  const mcqStats = userId
    ? await db
        .select({
          subject: mcqScoresTable.subject,
          class: mcqScoresTable.class,
          board: mcqScoresTable.board,
          attempts: sql<number>`count(*)::int`,
          bestScore: max(mcqScoresTable.percentage),
          avgScore: avg(mcqScoresTable.percentage),
          lastAt: sql<string>`MAX(${mcqScoresTable.createdAt})`,
        })
        .from(mcqScoresTable)
        .where(eq(mcqScoresTable.userId, userId))
        .groupBy(mcqScoresTable.subject, mcqScoresTable.class, mcqScoresTable.board)
    : [];

  // 4. Doubts count per subject/class for this user
  const doubtsCounts = userId
    ? await db
        .select({
          subject: doubtsTable.subject,
          class: doubtsTable.class,
          count: sql<number>`count(*)::int`,
          lastAt: sql<string>`MAX(${doubtsTable.createdAt})`,
        })
        .from(doubtsTable)
        .where(and(eq(doubtsTable.userId, userId), sql`${doubtsTable.subject} IS NOT NULL`))
        .groupBy(doubtsTable.subject, doubtsTable.class)
    : [];

  // Build maps for fast lookup
  const notesMap = new Map<string, number>();
  for (const n of notesCounts) {
    notesMap.set(`${n.subject}|${n.class}|${n.board}`, n.count);
  }

  const mcqMap = new Map<string, (typeof mcqStats)[number]>();
  for (const m of mcqStats) {
    mcqMap.set(`${m.subject}|${m.class}|${m.board}`, m);
  }

  const doubtsMap = new Map<string, { count: number; lastAt: string }>();
  for (const d of doubtsCounts) {
    // doubts don't always have board — match by subject+class across all boards
    const key = `${d.subject}|${d.class}`;
    const existing = doubtsMap.get(key);
    if (!existing) {
      doubtsMap.set(key, { count: d.count, lastAt: d.lastAt });
    } else {
      doubtsMap.set(key, {
        count: existing.count + d.count,
        lastAt: d.lastAt > existing.lastAt ? d.lastAt : existing.lastAt,
      });
    }
  }

  // Assemble result
  const result = categories.map((cat) => {
    const mcq = mcqMap.get(`${cat.subject}|${cat.class}|${cat.board}`);
    const notes = notesMap.get(`${cat.subject}|${cat.class}|${cat.board}`) ?? 0;
    const doubts = doubtsMap.get(`${cat.subject}|${cat.class}`);

    const mcqAttempts = mcq?.attempts ?? 0;
    const bestMcqScore = mcq?.bestScore != null ? parseFloat(String(mcq.bestScore)) : null;
    const avgMcqScore = mcq?.avgScore != null ? parseFloat(String(mcq.avgScore)) : null;
    const doubtsAsked = doubts?.count ?? 0;

    const lastActivityAt = [mcq?.lastAt, doubts?.lastAt]
      .filter(Boolean)
      .sort()
      .pop() ?? null;

    // Determine progress level
    let progressLevel: "not_started" | "beginner" | "intermediate" | "advanced" = "not_started";
    if (mcqAttempts > 0 || doubtsAsked > 0) {
      if (bestMcqScore !== null && bestMcqScore >= 80) progressLevel = "advanced";
      else if (bestMcqScore !== null && bestMcqScore >= 50) progressLevel = "intermediate";
      else progressLevel = "beginner";
    }

    return {
      subject: cat.subject,
      class: cat.class,
      board: cat.board,
      notesAvailable: notes,
      mcqAttempts,
      bestMcqScore,
      avgMcqScore,
      doubtsAsked,
      lastActivityAt,
      progressLevel,
    };
  });

  res.json(result);
});

export default router;
