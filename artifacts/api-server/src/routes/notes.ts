import { Router, type IRouter } from "express";
import { db, notesTable } from "@workspace/db";
import { like, eq, and, type SQL } from "drizzle-orm";
import {
  ListNotesQueryParams,
  GetNoteParams,
  ListNotesResponse,
  GetNoteResponse,
  ListNoteSubjectsResponse,
} from "@workspace/api-zod";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/notes", async (req, res): Promise<void> => {
  const query = ListNotesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions: SQL[] = [];
  if (query.data.subject) conditions.push(eq(notesTable.subject, query.data.subject));
  if (query.data.class) conditions.push(eq(notesTable.class, Number(query.data.class)));
  if (query.data.board) conditions.push(eq(notesTable.board, query.data.board));
  if (query.data.medium) conditions.push(eq(notesTable.medium, query.data.medium));
  if (query.data.search) conditions.push(like(notesTable.title, `%${query.data.search}%`));

  const notes = await db
    .select()
    .from(notesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(notesTable.createdAt);

  res.json(ListNotesResponse.parse(notes));
});

router.get("/notes/subjects", async (_req, res): Promise<void> => {
  const subjects = await db
    .select({
      subject: notesTable.subject,
      class: notesTable.class,
      board: notesTable.board,
      count: sql<number>`count(*)::int`,
    })
    .from(notesTable)
    .groupBy(notesTable.subject, notesTable.class, notesTable.board)
    .orderBy(notesTable.class, notesTable.subject);

  res.json(ListNoteSubjectsResponse.parse(subjects));
});

router.get("/notes/:id", async (req, res): Promise<void> => {
  const params = GetNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [note] = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.id, params.data.id));

  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  res.json(GetNoteResponse.parse(note));
});

export default router;
