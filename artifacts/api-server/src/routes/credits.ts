import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, userCreditsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

async function getOrCreateCredits(userId: string) {
  const existing = await db
    .select()
    .from(userCreditsTable)
    .where(eq(userCreditsTable.userId, userId));

  if (existing.length > 0) return existing[0];

  const [created] = await db
    .insert(userCreditsTable)
    .values({ userId, credits: 20 })
    .returning();

  return created;
}

router.get("/credits", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);

  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const balance = await getOrCreateCredits(userId);
  res.json(balance);
});

router.post("/credits/use", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);

  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const { feature, amount } = req.body as { feature?: string; amount?: number };

  if (!feature || typeof amount !== "number" || amount <= 0) {
    res.status(400).json({ error: "feature and amount are required" });
    return;
  }

  const current = await getOrCreateCredits(userId);

  if (current.credits < amount) {
    res.status(402).json({
      error: "Insufficient credits",
      currentCredits: current.credits,
      required: amount,
    });
    return;
  }

  const [updated] = await db
    .update(userCreditsTable)
    .set({ credits: sql`credits - ${amount}`, updatedAt: new Date() })
    .where(eq(userCreditsTable.userId, userId))
    .returning();

  res.json(updated);
});

export { getOrCreateCredits };
export default router;
