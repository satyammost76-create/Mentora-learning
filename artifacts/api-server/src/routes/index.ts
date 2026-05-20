import { Router, type IRouter } from "express";
import healthRouter from "./health";
import notesRouter from "./notes";
import mcqRouter from "./mcq";
import doubtsRouter from "./doubts";
import openaiRouter from "./openai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(notesRouter);
router.use(mcqRouter);
router.use(doubtsRouter);
router.use(openaiRouter);

export default router;
