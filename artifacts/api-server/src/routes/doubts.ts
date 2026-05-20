import { Router, type IRouter } from "express";
import { db, doubtsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  SaveDoubtBody,
  DeleteDoubtParams,
  ListDoubtsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/doubts", async (_req, res): Promise<void> => {
  const doubts = await db
    .select()
    .from(doubtsTable)
    .orderBy(desc(doubtsTable.createdAt));

  res.json(ListDoubtsResponse.parse(doubts));
});

router.post("/doubts", async (req, res): Promise<void> => {
  const parsed = SaveDoubtBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [doubt] = await db
    .insert(doubtsTable)
    .values(parsed.data)
    .returning();

  res.status(201).json(doubt);
});

router.delete("/doubts/:id", async (req, res): Promise<void> => {
  const params = DeleteDoubtParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(doubtsTable)
    .where(eq(doubtsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Doubt not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
