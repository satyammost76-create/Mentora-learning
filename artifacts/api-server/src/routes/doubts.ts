import { Router, type IRouter } from "express";
import { db, doubtsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  SaveDoubtBody,
  DeleteDoubtParams,
  ListDoubtsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/doubts", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);

  const doubts = await db
    .select()
    .from(doubtsTable)
    .where(userId ? eq(doubtsTable.userId, userId) : undefined)
    .orderBy(desc(doubtsTable.createdAt));

  res.json(ListDoubtsResponse.parse(doubts));
});

router.post("/doubts", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  const parsed = SaveDoubtBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [doubt] = await db
    .insert(doubtsTable)
    .values({ ...parsed.data, userId: userId ?? null })
    .returning();

  res.status(201).json(doubt);
});

router.delete("/doubts/:id", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  const params = DeleteDoubtParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = userId
    ? and(eq(doubtsTable.id, params.data.id), eq(doubtsTable.userId, userId))
    : eq(doubtsTable.id, params.data.id);

  const [deleted] = await db
    .delete(doubtsTable)
    .where(conditions)
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Doubt not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
