import { Router, type IRouter } from "express";
import { db, conversations as conversationsTable, messages as messagesTable, userCreditsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  CreateOpenaiConversationBody,
  GetOpenaiConversationParams,
  DeleteOpenaiConversationParams,
  ListOpenaiMessagesParams,
  SendOpenaiMessageParams,
  SendOpenaiMessageBody,
  ListOpenaiConversationsResponse,
  GetOpenaiConversationResponse,
  ListOpenaiMessagesResponse,
  GenerateOpenaiImageBody,
  GenerateOpenaiImageResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/openai/conversations", async (_req, res): Promise<void> => {
  const conversations = await db
    .select()
    .from(conversationsTable)
    .orderBy(desc(conversationsTable.createdAt));
  res.json(ListOpenaiConversationsResponse.parse(conversations));
});

router.post("/openai/conversations", async (req, res): Promise<void> => {
  const parsed = CreateOpenaiConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [conversation] = await db
    .insert(conversationsTable)
    .values({ title: parsed.data.title })
    .returning();

  res.status(201).json(conversation);
});

router.get("/openai/conversations/:id", async (req, res): Promise<void> => {
  const params = GetOpenaiConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [conversation] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));

  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  res.json(GetOpenaiConversationResponse.parse({ ...conversation, messages }));
});

router.delete("/openai/conversations/:id", async (req, res): Promise<void> => {
  const params = DeleteOpenaiConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/openai/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = ListOpenaiMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  res.json(ListOpenaiMessagesResponse.parse(messages));
});

router.post("/openai/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = SendOpenaiMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SendOpenaiMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [conversation] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.id));

  if (!conversation) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const { userId: authUserId } = getAuth(req);
  if (authUserId) {
    const existing = await db.select().from(userCreditsTable).where(eq(userCreditsTable.userId, authUserId));
    if (existing.length === 0) {
      await db.insert(userCreditsTable).values({ userId: authUserId, credits: 18 });
    } else if (existing[0].credits < 2) {
      res.status(402).json({ error: "Insufficient credits", currentCredits: existing[0].credits, required: 2 });
      return;
    } else {
      await db.update(userCreditsTable).set({ credits: sql`credits - 2`, updatedAt: new Date() }).where(eq(userCreditsTable.userId, authUserId));
    }
  }

  await db.insert(messagesTable).values({
    conversationId: params.data.id,
    role: "user",
    content: parsed.data.content,
  });

  const history = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, params.data.id))
    .orderBy(messagesTable.createdAt);

  const chatMessages = [
    {
      role: "system" as const,
      content: `You are EduAI, an expert tutor for Bihar Board and CBSE students from Class 1 to 12. 
      Always provide clear, step-by-step explanations in both Hindi and English. 
      Format your response as:
      
      **Hindi (हिंदी):**
      [Explanation in Hindi]
      
      **English:**
      [Explanation in English]
      
      Be encouraging, patient, and use simple language appropriate for the student's grade level.`,
    },
    ...history.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";
  const stream = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 8192,
    messages: chatMessages,
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) {
      fullResponse += content;
      res.write(`data: ${JSON.stringify({ content })}\n\n`);
    }
  }

  await db.insert(messagesTable).values({
    conversationId: params.data.id,
    role: "assistant",
    content: fullResponse,
  });

  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  res.end();
});

router.post("/openai/schedule", async (req, res): Promise<void> => {
  const { board, class: cls, examDate, weakSubjects } = req.body as {
    board?: string;
    class?: number;
    examDate?: string;
    weakSubjects?: string[];
  };

  if (!board || !cls || !examDate || !Array.isArray(weakSubjects)) {
    res.status(400).json({ error: "board, class, examDate, and weakSubjects are required" });
    return;
  }

  const today = new Date();
  const exam = new Date(examDate);
  const daysLeft = Math.max(1, Math.floor((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
  const totalWeeks = Math.min(Math.ceil(daysLeft / 7), 12);

  const systemPrompt = `You are an expert academic planner for Indian school students. 
Always respond with valid JSON only — no markdown, no explanation outside the JSON object.`;

  const userPrompt = `Create a ${totalWeeks}-week personalised study schedule for a Class ${cls} ${board} student.
Exam date: ${examDate} (${daysLeft} days away).
Subjects needing extra focus: ${weakSubjects.length > 0 ? weakSubjects.join(", ") : "none specified"}.

Return ONLY this exact JSON structure (no extra text):
{
  "title": "Study Plan — Class ${cls} ${board}",
  "totalDays": ${daysLeft},
  "totalWeeks": ${totalWeeks},
  "weeklyPlan": [
    {
      "week": 1,
      "theme": "Foundation Building",
      "days": [
        {
          "day": "Monday",
          "sessions": [
            {
              "subject": "Mathematics",
              "duration": "2 hours",
              "topics": ["Topic 1", "Topic 2"],
              "tip": "One practical study tip for this session"
            }
          ]
        }
      ]
    }
  ],
  "generalTips": ["Tip 1", "Tip 2", "Tip 3", "Tip 4", "Tip 5"]
}

Rules:
- Each day should have 2–3 sessions
- Allocate more time and sessions to the weak subjects: ${weakSubjects.join(", ")}
- Week themes should progress logically (Foundation → Practice → Revision → Mock Tests)
- Topics should match the actual ${board} Class ${cls} syllabus
- Keep it realistic — max 6 hours of study per day
- Include Sunday as a light revision or rest day
- generalTips should be 5 practical, specific tips for this student`;

  const { userId: scheduleUserId } = getAuth(req);
  if (scheduleUserId) {
    const existing = await db.select().from(userCreditsTable).where(eq(userCreditsTable.userId, scheduleUserId));
    if (existing.length === 0) {
      await db.insert(userCreditsTable).values({ userId: scheduleUserId, credits: 15 });
    } else if (existing[0].credits < 5) {
      res.status(402).json({ error: "Insufficient credits", currentCredits: existing[0].credits, required: 5 });
      return;
    } else {
      await db.update(userCreditsTable).set({ credits: sql`credits - 5`, updatedAt: new Date() }).where(eq(userCreditsTable.userId, scheduleUserId));
    }
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 4096,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const schedule = JSON.parse(raw);
    res.json(schedule);
  } catch (error) {
    req.log.error({ error }, "Schedule generation failed");
    res.status(500).json({ error: "Failed to generate schedule. Please try again." });
  }
});

router.post("/openai/transcribe", async (req, res): Promise<void> => {
  const { audio, mimeType = "audio/webm" } = req.body as { audio?: string; mimeType?: string };

  if (!audio || typeof audio !== "string") {
    res.status(400).json({ error: "Audio data required" });
    return;
  }

  try {
    const { toFile } = await import("openai");
    const audioBuffer = Buffer.from(audio, "base64");
    const ext = mimeType.includes("mp4") || mimeType.includes("m4a")
      ? "mp4"
      : mimeType.includes("ogg")
      ? "ogg"
      : "webm";
    const audioFile = await toFile(audioBuffer, `audio.${ext}`, { type: mimeType });

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
    });

    res.json({ transcript: transcription.text });
  } catch (error) {
    req.log.error({ error }, "Transcription failed");
    res.status(500).json({ error: "Transcription failed" });
  }
});

router.post("/openai/generate-image", async (req, res): Promise<void> => {
  const parsed = GenerateOpenaiImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { generateImageBuffer } = await import("@workspace/integrations-openai-ai-server/image");
  const validSizes = ["1024x1024", "1536x1024", "1024x1536"] as const;
  const size = validSizes.includes(parsed.data.size as typeof validSizes[number])
    ? (parsed.data.size as typeof validSizes[number])
    : "1024x1024";

  const buffer = await generateImageBuffer(parsed.data.prompt, size);

  res.json(GenerateOpenaiImageResponse.parse({ b64_json: buffer.toString("base64") }));
});

export default router;
