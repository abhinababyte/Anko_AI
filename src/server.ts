import "dotenv/config";
import { createHash } from "node:crypto";
import express, { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import path from "node:path";
import { authRouter, requireAuth, requireStudent, requireTeacher } from "./auth.js";
import { MISCONCEPTIONS, QUESTION_BANK, type Language } from "./data.js";
import {
  MemoryTimeoutError,
  MemoryUnavailableError,
  add_batch_file,
  correct_single_memory,
  get_geniffy_status,
  is_geniffy_configured,
  what_do_you_remember,
} from "./memory.js";
import { CohortStore, StoreConflictError, getStore } from "./store.js";
import {
  TeacherInputError,
  askTutor,
  getTeacherStudentDrilldown,
  getTeacherWorksheet,
  getLlmMode,
  reopenStudentMisconception,
  syncCohortFromGeniffy,
  forgetStudentCompletely,
  getStudentMemoryInspection,
  getTeacherBatchOverview,
  gradeAttempt,
  listStudents,
  openTutorSession,
  resetDemoCohort,
  submitAttempt,
  uploadCustomBatchFile,
  uploadDefaultSyllabusToBatch,
} from "./tutor.js";

const MAX_REASONING_CHARS = 2000;
const MAX_ANSWER_CHARS = 200;
const MAX_QUESTION_CHARS = 500;

/** Memory is on unless the client explicitly sends memoryEnabled: false. */
const memoryFlag = (body: unknown) => (body as { memoryEnabled?: unknown } | undefined)?.memoryEnabled !== false;
const asLanguage = (v: unknown): Language | undefined => (v === "bn" || v === "en" ? v : undefined);

const MAX_CORRECTION_CHARS = 2000;

/** Memory operations the routes use; injectable so tests can run without Geniffy. */
export interface MemoryRouteOps {
  correctSingle: typeof correct_single_memory;
  inspect: typeof what_do_you_remember;
}

export interface AppOptions {
  memoryOps?: Partial<MemoryRouteOps>;
}

function memoryRouter(store: CohortStore, ops: MemoryRouteOps): Router {
  const r = Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  });

  // Identity always comes from req.auth (verified signed cookie). Body/query user ids are ignored.
  r.post("/attempt", requireStudent, async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const questionId = typeof body.questionId === "string" ? body.questionId : "";
    const answer = typeof body.answer === "string" ? body.answer.slice(0, MAX_ANSWER_CHARS) : "";
    const reasoning =
      typeof body.reasoning === "string" ? body.reasoning.slice(0, MAX_REASONING_CHARS) : "";
    if (!questionId || !answer.trim()) {
      res.status(400).json({ error: "questionId_and_answer_required" });
      return;
    }
    const graded = gradeAttempt(questionId, answer, reasoning);
    if (!graded) {
      res.status(404).json({ error: "unknown_question" });
      return;
    }
    const studentId = req.auth!.uid;
    await store.ensureStudent(studentId);
    const { attempt, mastered } = await store.recordAttempt(studentId, graded);
    const student = store.getStudent(studentId)!;
    res.status(202).json({
      attempt: {
        id: attempt.id,
        correct: attempt.correct,
        misconception: attempt.misconception,
        memoryStatus: attempt.memoryStatus,
      },
      mastered,
      misconceptions: student.misconceptions,
    });
  });

  r.get("/state", requireStudent, async (req, res) => {
    res.json(await store.ensureStudent(req.auth!.uid));
  });

  r.get("/attempts/:id", requireStudent, (req, res) => {
    const a = store.getAttempt(req.auth!.uid, String(req.params.id));
    if (!a) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    res.json(a);
  });

  r.get("/remember", requireStudent, async (req, res) => {
    res.json(await what_do_you_remember(req.auth!.uid));
  });

  r.get("/inspect", requireStudent, async (req, res) => {
    res.json(await getStudentMemoryInspection(req.auth!.uid, store, { inspect: ops.inspect }));
  });

  // Correct / retire ONE memory in the caller's own space (student_<cookie uid>, never a body id).
  r.post("/correct", requireStudent, async (req, res) => {
    const body = (req.body ?? {}) as { memoryId?: unknown; correctionText?: unknown };
    const memoryId = typeof body.memoryId === "number" ? body.memoryId : Number.NaN;
    const correctionText = typeof body.correctionText === "string" ? body.correctionText.trim() : "";
    if (!Number.isSafeInteger(memoryId) || memoryId <= 0) {
      res.status(400).json({ error: "memoryId_must_be_positive_integer" });
      return;
    }
    if (!correctionText || correctionText.length > MAX_CORRECTION_CHARS) {
      res.status(400).json({ error: "correctionText_required_max_2000_chars" });
      return;
    }
    const studentId = req.auth!.uid;
    const result = await ops.correctSingle(studentId, memoryId, correctionText);
    const inspection = await getStudentMemoryInspection(studentId, store, { inspect: ops.inspect });
    res.status(result.corrected ? 200 : result.missing ? 404 : 502).json({ result, inspection });
  });

  r.post("/reconcile", requireAuth, async (_req, res) => {
    await store.tick();
    res.json({ ok: true, store: store.stats() });
  });

  r.post("/reconstruct", requireStudent, async (req, res) => {
    res.json(await store.reconstructStudentFromGeniffy(req.auth!.uid));
  });

  r.delete("/me", requireStudent, async (req, res) => {
    res.json(await forgetStudentCompletely(req.auth!.uid, store));
  });

  r.get("/status", requireAuth, (_req, res) => {
    res.json({ geniffy: get_geniffy_status(), store: store.stats() });
  });

  r.post("/batch-file", requireTeacher, upload.single("file"), async (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: "file_required" });
      return;
    }
    const externalId = `batchfile:${createHash("sha256").update(file.buffer).digest("hex").slice(0, 32)}`;
    const { source, reused } = await add_batch_file(new Uint8Array(file.buffer), {
      filename: file.originalname,
      externalId,
      title: typeof req.body?.title === "string" ? req.body.title.slice(0, 200) : file.originalname,
    });
    res.status(reused ? 200 : 201).json({ source, reused });
  });

  return r;
}

function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof TeacherInputError || err instanceof RangeError) {
    res.status(400).json({ error: "invalid_input", message: err.message });
  } else if (err instanceof StoreConflictError) {
    res.status(409).json({ error: "conflict", message: err.message });
  } else if (err instanceof MemoryUnavailableError) {
    res.status(503).json({ error: "memory_unavailable", message: err.message });
  } else if (err instanceof MemoryTimeoutError) {
    res.status(504).json({ error: "memory_timeout", message: err.message });
  } else if ((err as { type?: string })?.type === "entity.parse.failed") {
    res.status(400).json({ error: "invalid_json" });
  } else {
    console.error("[server]", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "internal_error" });
  }
}

export function createApp(store: CohortStore, options: AppOptions = {}) {
  const app = express();
  const memoryOps: MemoryRouteOps = {
    correctSingle: options.memoryOps?.correctSingle ?? correct_single_memory,
    inspect: options.memoryOps?.inspect ?? what_do_you_remember,
  };
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });

  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      geniffy: get_geniffy_status(),
      store: store.stats(),
      llmMode: getLlmMode(),
    });
  });

  app.use("/api/auth", authRouter());
  app.use("/api/memory", memoryRouter(store, memoryOps));

  app.get("/api/bootstrap", (_req, res) => {
    res.json({
      students: listStudents(store),
      topics: Array.from(new Set(QUESTION_BANK.map((q) => q.topic))),
      misconceptions: MISCONCEPTIONS,
      questions: QUESTION_BANK,
      geniffy: get_geniffy_status(),
      llmMode: getLlmMode(),
    });
  });

  app.post("/api/tutor/open", requireStudent, async (req, res) => {
    const { topic, sessionDate, language } = (req.body ?? {}) as {
      topic?: string;
      sessionDate?: string;
      language?: unknown;
    };
    const data = await openTutorSession(
      {
        studentId: req.auth!.uid, // strictly from verified signed cookie
        topic: typeof topic === "string" && topic ? topic : "auto",
        sessionDate: typeof sessionDate === "string" ? sessionDate : "",
        language: asLanguage(language),
        memoryEnabled: memoryFlag(req.body),
      },
      store
    );
    res.json(data);
  });

  app.post("/api/tutor/attempt", requireStudent, async (req, res) => {
    const { questionId, studentAnswer, reasoning, sessionDate, language } = (req.body ?? {}) as {
      questionId?: string;
      studentAnswer?: string;
      reasoning?: string;
      sessionDate?: string;
      language?: unknown;
    };
    const result = await submitAttempt(
      {
        studentId: req.auth!.uid, // strictly from verified signed cookie
        questionId: questionId || "frac_1",
        studentAnswer: String(studentAnswer ?? "").slice(0, MAX_ANSWER_CHARS),
        reasoning: String(reasoning ?? "").slice(0, MAX_REASONING_CHARS),
        sessionDate: typeof sessionDate === "string" ? sessionDate : "",
        language: asLanguage(language),
        memoryEnabled: memoryFlag(req.body),
      },
      store
    );
    res.json(result);
  });

  // Read-only open Q&A: recalls memory, never writes the question or the reply anywhere.
  app.post("/api/tutor/ask", requireStudent, async (req, res) => {
    const body = (req.body ?? {}) as { question?: unknown; language?: unknown };
    const question = typeof body.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_CHARS) : "";
    if (!question) {
      res.status(400).json({ error: "question_required" });
      return;
    }
    res.json(
      await askTutor({
        studentId: req.auth!.uid,
        question,
        language: asLanguage(body.language),
        memoryEnabled: memoryFlag(req.body),
      })
    );
  });

  app.get("/api/teacher/batch", requireTeacher, async (req, res) => {
    const lang = req.query.lang === "bn" ? "bn" : "en";
    res.json(await getTeacherBatchOverview(lang, store));
  });

  // Refresh every cohort student from their Geniffy space (bounded concurrency; no-op without a key).
  app.post("/api/teacher/sync", requireTeacher, async (req, res) => {
    const lang = asLanguage((req.body as { lang?: unknown } | undefined)?.lang) ?? (req.query.lang === "bn" ? "bn" : "en");
    res.json(await syncCohortFromGeniffy(lang, store));
  });

  // Teacher override: reopen a (mastered) misconception for one student.
  app.post("/api/teacher/reopen", requireTeacher, async (req, res) => {
    const body = (req.body ?? {}) as { studentId?: unknown; misconceptionId?: unknown; note?: unknown };
    if (typeof body.studentId !== "string" || typeof body.misconceptionId !== "string") {
      res.status(400).json({ error: "studentId_and_misconceptionId_required" });
      return;
    }
    res.json(
      await reopenStudentMisconception(
        {
          studentId: body.studentId,
          misconceptionId: body.misconceptionId,
          note: typeof body.note === "string" ? body.note.slice(0, 500) : "",
          by: req.auth!.uid,
        },
        store
      )
    );
  });

  app.get("/api/teacher/student/:studentId", requireTeacher, (req, res) => {
    res.json(getTeacherStudentDrilldown(String(req.params.studentId), store));
  });

  app.get("/api/teacher/worksheet", requireTeacher, async (req, res) => {
    const lang = req.query.lang === "bn" ? "bn" : "en";
    const worksheet = await getTeacherWorksheet(lang, store);
    if (req.query.format === "md") {
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="remedial-worksheet-${lang}-${worksheet.date}.md"`);
      res.send(worksheet.markdown);
      return;
    }
    res.json(worksheet);
  });

  app.post("/api/teacher/syllabus/default", requireTeacher, async (_req, res) => {
    res.json(await uploadDefaultSyllabusToBatch());
  });

  app.post(
    "/api/teacher/syllabus/upload",
    requireTeacher,
    upload.single("file"),
    async (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: "Please attach a syllabus or notes file." });
        return;
      }
      res.json(await uploadCustomBatchFile(req.file.buffer, req.file.originalname));
    }
  );

  app.post("/api/demo/reset", requireAuth, async (_req, res) => {
    res.json({ students: await resetDemoCohort(store) });
  });

  app.use(express.static(path.resolve(process.cwd(), "public")));
  app.use(errorHandler);
  return app;
}

if (import.meta.main) {
  const store = getStore();
  await store.load();
  if (store.loadedFromEmptyDisk) {
    console.warn(
      `[store] ${store.file} not found - student state will be reconstructed from Geniffy on access`
    );
  }
  if (!is_geniffy_configured()) {
    console.warn("[memory] GENIFFY_API_KEY not set - running with local cache fallback");
  }
  store.start();

  const port = Number(process.env.PORT || 3000);
  const server = createApp(store).listen(port, () => {
    console.log(`অঙ্ক AI (PS-03 Adaptive Tutor) listening at http://localhost:${port}`);
  });

  const shutdown = async () => {
    server.close();
    await store.stop();
    process.exit(0);
  };
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}
