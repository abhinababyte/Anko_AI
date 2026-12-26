import "dotenv/config";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import express, { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import path from "node:path";
import { authRouter, requireAuth, requireStudent, requireTeacher, studentExamOf } from "./auth.js";
import {
  ASK_SUGGESTIONS,
  CHAPTERS,
  EXAM_META,
  EXAM_SUBJECTS,
  MISCONCEPTIONS,
  QUESTION_BANK,
  SUBJECT_META,
  TEACHER_PROFILES,
  examHasSubject,
  findQuestion,
  isExamId,
  isSubjectId,
  syllabusFor,
  type ExamId,
  type Language,
  type SubjectId,
} from "./data.js";
import {
  MemoryTimeoutError,
  MemoryUnavailableError,
  add_batch_file,
  correct_single_memory,
  getMemoryHistory,
  get_geniffy_status,
  is_geniffy_configured,
  query_student_memory,
  redactSecrets,
  what_do_you_remember,
} from "./memory.js";
import { DoubtDesk, type DoubtStoreOptions, type RememberDoubt } from "./doubts.js";
import { CohortStore, StoreConflictError, getStore } from "./store.js";
import {
  MAX_ANSWER_CHARS,
  MAX_REASONING_CHARS,
  ScopeError,
  TeacherInputError,
  askTeacherTutor,
  askTutor,
  buildAdaptiveMiniMock,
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
  parseConfidence,
  resetDemoCohort,
  submitAdaptiveMiniMock,
  submitAttempt,
  uploadCustomBatchFile,
  uploadDefaultSyllabusToBatch,
  uploadSubjectSyllabusToBatch,
  type CurriculumScope,
} from "./tutor.js";

const MAX_QUESTION_CHARS = 500;

/** Memory is on unless the client explicitly sends memoryEnabled: false. */
const memoryFlag = (body: unknown) => (body as { memoryEnabled?: unknown } | undefined)?.memoryEnabled !== false;
const asLanguage = (v: unknown): Language | undefined => (v === "bn" || v === "en" ? v : undefined);

const MAX_CORRECTION_CHARS = 2000;

/** Optional string field: undefined when missing / empty / not a string. */
const optStr = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim().slice(0, 64) : undefined);

/** A student's exam: the signed cookie's, else (pre-V2 cookies) their profile's. */
function studentExam(req: Request): ExamId {
  return req.auth!.exam ?? studentExamOf(req.auth!.uid)!;
}

/**
 * A teacher's locked scope, strictly from the verified cookie (never body / query), plus an
 * optional chapter filter from the query (?chapter= or ?chapterId=; validated in tutor.ts).
 */
function teacherScope(req: Request): CurriculumScope {
  return {
    examId: req.auth!.exam,
    subjectId: req.auth!.subject,
    chapterId: optStr(req.query.chapterId) ?? optStr(req.query.chapter),
  };
}

/** Minimal valid one-page PDF, served only if a syllabus file is missing on disk. */
const FALLBACK_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\n" +
    "trailer<</Root 1 0 R>>\n%%EOF\n",
  "latin1"
);

/** Memory operations the routes use; injectable so tests can run without Geniffy. */
export interface MemoryRouteOps {
  correctSingle: typeof correct_single_memory;
  inspect: typeof what_do_you_remember;
  query: typeof query_student_memory;
  history: typeof getMemoryHistory;
}

export interface AppOptions {
  memoryOps?: Partial<MemoryRouteOps>;
  /** where doubts and their photos are kept; tests always use a temp folder */
  doubts?: DoubtStoreOptions & { remember?: RememberDoubt };
}

/** One line about the local tracker, shown when Geniffy itself cannot be asked. */
function localTrackerNote(store: CohortStore, studentId: string): string {
  const student = store.getStudent(studentId);
  const all = Object.values(student?.misconceptions ?? {});
  const mastered = all.filter((m) => m.status === "mastered").length;
  return (
    `Local tracker on this server: ${student?.attempts.length ?? 0} attempts, ` +
    `${all.length - mastered} active mistakes, ${mastered} mastered (2 correct in a row).`
  );
}

function memoryRouter(store: CohortStore, ops: MemoryRouteOps, doubts: DoubtDesk): Router {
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
    if (findQuestion(questionId)?.examId !== studentExam(req)) {
      res.status(403).json({ error: "forbidden_exam_scope" });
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
    res.json(await getStudentMemoryInspection(req.auth!.uid, store, { inspect: ops.inspect, sessionDate: optStr(req.query.date) }));
  });

  // Ask the caller's own space a question (student_<cookie uid>, never a body id). Read-only.
  r.post("/query", requireStudent, async (req, res) => {
    const raw = (req.body as { question?: unknown } | undefined)?.question;
    const question = typeof raw === "string" ? raw.trim() : "";
    if (!question) {
      res.status(400).json({ error: "question_required" });
      return;
    }
    const studentId = req.auth!.uid;
    // query_student_memory caps the question at 400 characters
    res.json(await ops.query(studentId, question, localTrackerNote(store, studentId)));
  });

  // The versions Geniffy links to ONE memory in the caller's own space (never a body / query id). Read-only.
  r.get("/:id/history", requireStudent, async (req, res) => {
    const raw = String(req.params.id);
    const memoryId = /^\d+$/.test(raw) ? Number(raw) : Number.NaN;
    if (!Number.isSafeInteger(memoryId) || memoryId <= 0) {
      res.status(400).json({ error: "memoryId_must_be_positive_integer" });
      return;
    }
    const found = await ops.history(req.auth!.uid, memoryId); // 503 without a Geniffy key
    if (!found) {
      res.status(404).json({ error: "memory_not_found" });
      return;
    }
    res.json({ ...found, geniffyStatus: get_geniffy_status() });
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
    const inspection = await getStudentMemoryInspection(studentId, store, { inspect: ops.inspect, sessionDate: optStr(req.query.date) });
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
    await doubts.settled(req.auth!.uid);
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
  if (err instanceof ScopeError) {
    res.status(err.status).json({ error: err.code, message: err.message });
  } else if (err instanceof TeacherInputError || err instanceof RangeError) {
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
    res.status(500).json({ error: err instanceof Error ? redactSecrets(err.message) : "internal_error" });
  }
}

export function createApp(store: CohortStore, options: AppOptions = {}) {
  const app = express();
  const memoryOps: MemoryRouteOps = {
    correctSingle: options.memoryOps?.correctSingle ?? correct_single_memory,
    inspect: options.memoryOps?.inspect ?? what_do_you_remember,
    query: options.memoryOps?.query ?? query_student_memory,
    history: options.memoryOps?.history ?? getMemoryHistory,
  };
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });

  const doubts = new DoubtDesk(options.doubts, options.doubts?.remember);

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

  app.use(
    "/api/auth",
    authRouter({
      onRegister: (uid) => store.seedStudentIfEmpty({ id: uid, attempts: [], misconceptions: {} }),
      onDeleteStudent: (uid) => doubts.store.deleteStudent(uid),
      onStudentDeleted: async (uid) => {
        await doubts.settled(uid); // a summary still being saved would bring the erased space back
        return (await store.forgetStudent(uid, { bestEffort: true })).remote !== "failed";
      },
    })
  );
  app.use("/api/memory", memoryRouter(store, memoryOps, doubts));
  app.use("/api/doubts", doubts.router());

  app.get("/api/bootstrap", (_req, res) => {
    res.json({
      students: listStudents(store),
      topics: Array.from(new Set(QUESTION_BANK.map((q) => q.topic))),
      misconceptions: MISCONCEPTIONS,
      // public route: id and topic only, never prompts with their answers, traps, hints or reasoning
      questions: QUESTION_BANK.map(({ id, topic }) => ({ id, topic })),
      exams: EXAM_META,
      subjects: SUBJECT_META,
      examSubjects: EXAM_SUBJECTS,
      chapters: CHAPTERS,
      askSuggestions: ASK_SUGGESTIONS,
      teachers: Object.values(TEACHER_PROFILES),
      geniffy: get_geniffy_status(),
      llmMode: getLlmMode(),
    });
  });

  /** Student scope fields from the body; the exam always comes from the signed cookie. */
  const studentScopeFromBody = (req: Request) => {
    const body = (req.body ?? {}) as { subjectId?: unknown; subject?: unknown; chapterId?: unknown; chapter?: unknown };
    return {
      examId: studentExam(req),
      subjectId: optStr(body.subjectId) ?? optStr(body.subject),
      chapterId: optStr(body.chapterId) ?? optStr(body.chapter),
    };
  };

  app.post("/api/tutor/open", requireStudent, async (req, res) => {
    const { topic, sessionDate, language } = (req.body ?? {}) as {
      topic?: string;
      sessionDate?: string;
      language?: unknown;
    };
    const data = await openTutorSession(
      {
        studentId: req.auth!.uid, // strictly from verified signed cookie
        ...studentScopeFromBody(req), // exam from the cookie; subject / chapter validated in tutor.ts (400)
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
    const { questionId, studentAnswer, reasoning, sessionDate, language, confidence } = (req.body ?? {}) as {
      questionId?: string;
      studentAnswer?: string;
      reasoning?: string;
      sessionDate?: string;
      language?: unknown;
      confidence?: unknown;
    };
    const rated = parseConfidence(confidence); // optional; 400 invalid_confidence for an unknown value
    const result = await submitAttempt(
      {
        studentId: req.auth!.uid, // strictly from verified signed cookie
        examId: studentExam(req), // a question of another exam is refused (403)
        questionId: questionId || "frac_1",
        studentAnswer: String(studentAnswer ?? "").slice(0, MAX_ANSWER_CHARS),
        reasoning: String(reasoning ?? "").slice(0, MAX_REASONING_CHARS),
        confidence: rated,
        sessionDate: typeof sessionDate === "string" ? sessionDate : "",
        language: asLanguage(language),
        memoryEnabled: memoryFlag(req.body),
      },
      store
    );
    res.json(result);
  });

  // Adaptive Mini-Mock: up to 5 questions of the student's exam, sent without any answers.
  app.post("/api/tutor/mock", requireStudent, async (req, res) => {
    const { sessionDate, language, excludeQuestionIds } = (req.body ?? {}) as Record<string, unknown>;
    const { examId, subjectId } = studentScopeFromBody(req);
    res.json(
      await buildAdaptiveMiniMock(
        {
          studentId: req.auth!.uid, // strictly from verified signed cookie
          examId,
          subjectId,
          sessionDate: typeof sessionDate === "string" ? sessionDate : "",
          language: asLanguage(language),
          memoryEnabled: memoryFlag(req.body),
          excludeQuestionIds: Array.isArray(excludeQuestionIds)
            ? excludeQuestionIds.filter((x): x is string => typeof x === "string").slice(-QUESTION_BANK.length)
            : [],
        },
        store
      )
    );
  });

  app.post("/api/tutor/mock/submit", requireStudent, async (req, res) => {
    const { items, sessionDate, language } = (req.body ?? {}) as Record<string, unknown>;
    res.json(
      await submitAdaptiveMiniMock(
        {
          studentId: req.auth!.uid, // strictly from verified signed cookie
          examId: studentExam(req),
          items, // validated in tutor.ts before anything is saved (400 / 403)
          sessionDate: typeof sessionDate === "string" ? sessionDate : "",
          language: asLanguage(language),
          memoryEnabled: memoryFlag(req.body),
        },
        store
      )
    );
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
        ...studentScopeFromBody(req),
        language: asLanguage(body.language),
        memoryEnabled: memoryFlag(req.body),
      })
    );
  });

  // ---- Teacher routes: every one is scoped to the (exam, subject) locked in the signed cookie ----

  // Read-only class-prep copilot: answers from the locked subject's batch data, never writes.
  app.post("/api/teacher/ask", requireTeacher, async (req, res) => {
    const body = (req.body ?? {}) as { question?: unknown; language?: unknown; chapterId?: unknown; chapter?: unknown };
    const question = typeof body.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_CHARS) : "";
    if (!question) {
      res.status(400).json({ error: "question_required" });
      return;
    }
    const scope = teacherScope(req); // exam + subject strictly from the cookie; body exam/subject are ignored
    const chapterId = optStr(body.chapterId) ?? optStr(body.chapter) ?? scope.chapterId;
    res.json(
      await askTeacherTutor({
        question,
        language: asLanguage(body.language),
        scope: { ...scope, chapterId },
        store,
      })
    );
  });
  app.get("/api/teacher/batch", requireTeacher, async (req, res) => {
    const lang = req.query.lang === "bn" ? "bn" : "en";
    res.json(await getTeacherBatchOverview(lang, store, teacherScope(req)));
  });

  // Refresh the teacher's exam cohort from Geniffy (bounded concurrency; no-op without a key).
  app.post("/api/teacher/sync", requireTeacher, async (req, res) => {
    const lang = asLanguage((req.body as { lang?: unknown } | undefined)?.lang) ?? (req.query.lang === "bn" ? "bn" : "en");
    res.json(await syncCohortFromGeniffy(lang, store, teacherScope(req)));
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
        store,
        teacherScope(req) // 403 for another exam's student or another subject's trap
      )
    );
  });

  app.get("/api/teacher/student/:studentId", requireTeacher, (req, res) => {
    res.json(getTeacherStudentDrilldown(String(req.params.studentId), store, teacherScope(req)));
  });

  app.get("/api/teacher/worksheet", requireTeacher, async (req, res) => {
    const lang = req.query.lang === "bn" ? "bn" : "en";
    const worksheet = await getTeacherWorksheet(lang, store, teacherScope(req));
    if (req.query.format === "md") {
      const { examId, subjectId, chapterId } = worksheet.scope;
      const slug = [examId, subjectId, chapterId !== "all" ? chapterId : null].filter(Boolean).join("-");
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="remedial-worksheet-${slug ? `${slug}-` : ""}${lang}-${worksheet.date}.md"`
      );
      res.send(worksheet.markdown);
      return;
    }
    res.json(worksheet);
  });

  app.post("/api/teacher/syllabus/default", requireTeacher, async (_req, res) => {
    res.json(await uploadDefaultSyllabusToBatch());
  });

  // The teacher's own subject syllabus (clean bilingual summary) -> shared batch space, idempotently.
  app.post("/api/teacher/syllabus/subject", requireTeacher, async (req, res) => {
    const { examId, subjectId } = teacherScope(req);
    res.json(await uploadSubjectSyllabusToBatch(examId!, subjectId!));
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
      res.json(await uploadCustomBatchFile(req.file.buffer, req.file.originalname, teacherScope(req)));
    }
  );

  // Official per-subject syllabus PDF (Madhyamik Class X / HS Class XII / WBJEE & NEET XI+XII).
  // Teachers: only their locked (exam, subject). Students: any subject of their own exam.
  app.get("/api/syllabus/pdf", requireAuth, (req, res) => {
    const auth = req.auth!;
    const qExam = optStr(req.query.exam) ?? optStr(req.query.examId);
    const qSubject = optStr(req.query.subject) ?? optStr(req.query.subjectId);
    let exam: ExamId;
    let subject: SubjectId;
    if (auth.role === "teacher") {
      if ((qExam && qExam !== auth.exam) || (qSubject && qSubject !== auth.subject)) {
        res.status(403).json({ error: "forbidden_subject_scope", message: "This teacher view is locked to one exam and subject." });
        return;
      }
      exam = auth.exam!;
      subject = auth.subject!;
    } else {
      const own = studentExam(req);
      if (qExam && !isExamId(qExam)) {
        res.status(400).json({ error: "invalid_exam" });
        return;
      }
      if (qExam && qExam !== own) {
        res.status(403).json({ error: "forbidden_exam_scope", message: `Your exam is ${EXAM_META[own].shortEn}.` });
        return;
      }
      if (!qSubject) {
        res.status(400).json({ error: "subject_required" });
        return;
      }
      if (!isSubjectId(qSubject) || !examHasSubject(own, qSubject)) {
        res.status(400).json({ error: "invalid_exam_subject" });
        return;
      }
      exam = own;
      subject = qSubject;
    }
    const entry = syllabusFor(exam, subject);
    if (!entry) {
      res.status(404).json({ error: "syllabus_not_found" });
      return;
    }
    const file = path.resolve(process.cwd(), entry.pdfRelativePath);
    const body = existsSync(file) ? readFileSync(file) : FALLBACK_PDF;
    const download = req.query.download === "1" || req.query.download === "true";
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", String(body.length));
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", `${download ? "attachment" : "inline"}; filename="${entry.pdfFilename}"`);
    res.end(body);
  });

  app.post("/api/demo/reset", requireAuth, async (_req, res) => {
    res.json({ students: await resetDemoCohort(store) });
  });

  // an unknown API route answers in JSON, whatever the method, and never with the web page
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "not_found" });
  });

  const publicDir = path.resolve(process.cwd(), "public");
  app.use(express.static(publicDir));
  // The web app's own addresses (web/src/lib/routes.ts), so opening or refreshing one works. They all get the
  // same public page: what it may show is decided by the cookie on every /api call, never by the address.
  app.get(["/login", "/student{/*rest}", "/teacher{/*rest}"], (_req, res) => {
    res.sendFile("index.html", { root: publicDir });
  });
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
