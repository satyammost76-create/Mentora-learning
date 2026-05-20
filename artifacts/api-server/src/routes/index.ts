import { Router, type IRouter } from "express";
import healthRouter from "./health";
import notesRouter from "./notes";
import mcqRouter from "./mcq";
import doubtsRouter from "./doubts";
import openaiRouter from "./openai";
import progressRouter from "./progress";

const router: IRouter = Router();

router.use(healthRouter);
router.use(notesRouter);
router.use(mcqRouter);
router.use(doubtsRouter);
router.use(openaiRouter);
router.use(progressRouter);

export default router;
