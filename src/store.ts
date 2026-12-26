/**
 * Local cohort cache + restart-safe background reconciler.
 *
 * - State lives in data/cohort_state.json written atomically via serialized queue.
 * - Pending Geniffy work lives in Attempt.memoryStatus, so jobs survive restarts.
 * - HTTP never waits on Geniffy extraction: recordAttempt() persists, kicks off
 *   remember() in the background, and returns immediately.
 */
import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { MISCONCEPTIONS, findQuestion, type Confidence } from "./data.js";
import * as memoryModule from "./memory.js";
import type { CorrectionResult, MemoryRecord, RememberOpts, SourceRecord } from "./memory.js";

export type MemoryStatus =
  | "pending_write"
  | "reading"
  | "learned"
  | "failed"
  | "correction_pending"
  | "corrected";

export interface Attempt {
  id: string;
  studentId: string;
  questionId: string;
  topic: string;
  questionText: string;
  answer: string;
  reasoning: string;
  correct: boolean;
  /** only present when the student rated themselves */
  confidence?: Confidence;
  targetMisconception: string | null;
  misconception: string | null;
  createdAt: string;
  geniffySourceId?: string;
  geniffyMemoryIds: number[];
  memoryStatus: MemoryStatus;
  correctionRequestedAt?: string;
  correctionNote?: string;
  tries: number;
  nextTryAt?: number;
  lastError?: string;
  reconstructed?: boolean;
}

export interface MisconceptionMastery {
  tag: string;
  status: "active" | "mastered";
  streak: number;
  required: number;
  lastSeenAt: string;
  masteredAt?: string;
  correctedMemoryIds: number[];
  fallbackNoteSourceId?: string;
}

/** A teacher override ("reopen"), kept locally and mirrored into the student's Geniffy space. */
export interface TeacherObservation {
  id: string;
  misconceptionId: string;
  note: string;
  by: string;
  createdAt: string;
  previousStatus: "active" | "mastered" | "none";
  geniffySourceId?: string;
  memoryStatus: "local_only" | "pending_write" | "saved" | "failed";
  lastError?: string;
}

export interface StudentState {
  id: string;
  attempts: Attempt[];
  misconceptions: Record<string, MisconceptionMastery>;
  /** teacher overrides; never counted as attempts */
  observations?: TeacherObservation[];
  reconstructedAt?: string;
  summary?: string;
}

export interface CohortState {
  version: 1;
  updatedAt: string;
  students: Record<string, StudentState>;
}

export interface AttemptInput {
  questionId: string;
  topic: string;
  questionText: string;
  answer: string;
  reasoning: string;
  correct: boolean;
  confidence?: Confidence;
  targetMisconception: string | null;
  misconception: string | null;
  saidAt?: string;
}

export interface MemoryPort {
  remember(userId: string, message: string, opts: RememberOpts): Promise<SourceRecord>;
  find_source_by_external_id(userId: string, externalId: string): Promise<SourceRecord | null>;
  wait_source_short(userId: string, sourceId: string, ms?: number): Promise<SourceRecord>;
  resolve_memories_for_source(
    userId: string,
    sourceId: string,
    misconception?: string | null
  ): Promise<number[]>;
  correct_misconception_memories(
    userId: string,
    ids: number[],
    note: string
  ): Promise<CorrectionResult>;
  forget(userId: string): Promise<void>;
  recall(userId: string, cue: string): Promise<string>;
  list_all_memories(userId: string): Promise<MemoryRecord[]>;
  list_all_sources(userId: string): Promise<SourceRecord[]>;
  buildAttemptMessage(a: {
    questionId: string;
    questionText: string;
    answer: string;
    reasoning: string;
  }): string;
  isRetryable(err: unknown): boolean;
  is_geniffy_configured(): boolean;
}

export const DEFAULT_STATE_FILE = resolve(process.cwd(), "data", "cohort_state.json");
export const MASTERY_REQUIRED = 2;
const MAX_TRIES = 6;
const MAX_JOBS_PER_TICK = 8;
const CORRECTION_EXTRACTION_GRACE_MS = 2 * 60_000;
const CORRECTED_MARKER = "[Corrected: mastered]";

const ACTIVE_STATUSES: ReadonlySet<MemoryStatus> = new Set([
  "pending_write",
  "reading",
  "correction_pending",
]);

const emptyState = (): CohortState => ({
  version: 1,
  updatedAt: new Date().toISOString(),
  students: {},
});
const clone = <T>(x: T): T => structuredClone(x);
const isActive = memoryModule.isActiveMemory;
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);

export async function atomicWriteFile(file: string, data: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    const fh = await open(tmp, "w");
    try {
      await fh.writeFile(data, "utf8");
      await fh.sync();
    } finally {
      await fh.close();
    }
    for (let i = 0; ; i++) {
      try {
        await rename(tmp, file);
        return;
      } catch (err) {
        const code = (err as NodeJS.ErrnoException).code;
        if (i >= 4 || (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES")) throw err;
        await new Promise((r) => setTimeout(r, 25 * (i + 1)));
      }
    }
  } catch (err) {
    await unlink(tmp).catch(() => {});
    throw err;
  }
}

export function touchMastery(student: StudentState, tag: string, at: string): MisconceptionMastery {
  return (student.misconceptions[tag] ??= {
    tag,
    status: "active",
    streak: 0,
    required: MASTERY_REQUIRED,
    lastSeenAt: at,
    correctedMemoryIds: [],
  });
}

/** Back to active with streak 0 (teacher reopen). correctedMemoryIds are kept. */
export function reopenMastery(m: MisconceptionMastery, at: string): void {
  m.status = "active";
  m.streak = 0;
  m.lastSeenAt = at;
  delete m.masteredAt;
  delete m.fallbackNoteSourceId;
}

export function applyMastery(student: StudentState, a: Attempt): string | null {
  const now = a.createdAt;
  const touch = (tag: string) => touchMastery(student, tag, now);

  if (!a.correct) {
    for (const tag of new Set(
      [a.misconception, a.targetMisconception].filter((t): t is string => !!t)
    )) {
      const m = touch(tag);
      m.status = "active";
      m.streak = 0;
      m.lastSeenAt = now;
      delete m.masteredAt;
      delete m.fallbackNoteSourceId;
    }
    return null;
  }

  const tag = a.targetMisconception;
  const m = tag ? student.misconceptions[tag] : undefined;
  if (!tag || !m || m.status !== "active") return null;
  m.streak += 1;
  m.lastSeenAt = now;
  if (m.streak >= m.required) {
    m.status = "mastered";
    m.masteredAt = now;
    return tag;
  }
  return null;
}

export function masteryNote(
  tag: string,
  m: MisconceptionMastery,
  questionId?: string
): string {
  const when = m.masteredAt ? new Date(m.masteredAt).toISOString().slice(0, 10) : "recently";
  return (
    `${CORRECTED_MARKER} Earlier I made the "${tag}" mistake` +
    (questionId ? ` on question ${questionId}` : "") +
    `. Since then I answered ${m.required} of ${m.required} follow-up questions on it correctly ` +
    `(checked against the answer key on ${when}). Treat this as a resolved past mistake, not a current one.`
  );
}

export interface StoreOptions {
  file?: string;
  memory?: MemoryPort;
  reconcileIntervalMs?: number;
  waitMs?: number;
}

export class CohortStore {
  readonly file: string;
  private readonly mem: MemoryPort;
  private readonly intervalMs: number;
  private readonly waitMs: number;
  private state: CohortState = emptyState();
  private writeChain: Promise<void> = Promise.resolve();
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticking: Promise<void> | null = null;
  private busy = new Set<string>();
  private inflight = new Map<string, Set<Promise<unknown>>>();
  private forgetting = new Set<string>();
  private reconstructTried = new Set<string>();
  loadedFromEmptyDisk = false;

  constructor(opts: StoreOptions = {}) {
    this.file = opts.file ?? DEFAULT_STATE_FILE;
    this.mem = opts.memory ?? (memoryModule satisfies MemoryPort);
    this.intervalMs = opts.reconcileIntervalMs ?? 4000;
    this.waitMs = opts.waitMs ?? 5000;
  }

  async load(): Promise<void> {
    let raw: string;
    try {
      raw = await readFile(this.file, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      this.state = emptyState();
      this.loadedFromEmptyDisk = true;
      return;
    }
    try {
      const parsed = JSON.parse(raw) as CohortState;
      if (parsed?.version !== 1 || typeof parsed.students !== "object") throw new Error("bad shape");
      this.state = parsed;
      this.loadedFromEmptyDisk = false;
    } catch (err) {
      const backup = `${this.file}.corrupt-${Date.now()}`;
      console.error(`[store] ${this.file} is unreadable (${errMsg(err)}); moved to ${backup}`);
      await rename(this.file, backup).catch(() => {});
      this.state = emptyState();
      this.loadedFromEmptyDisk = true;
    }
  }

  start(): void {
    if (this.timer) return;
    void this.tick();
    this.timer = setInterval(() => void this.tick(), this.intervalMs);
    this.timer.unref?.();
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    await this.ticking;
    await this.flush();
  }

  async flush(): Promise<void> {
    await this.writeChain;
  }

  private persist(): Promise<void> {
    this.state.updatedAt = new Date().toISOString();
    const snapshot = JSON.stringify(this.state, null, 2);
    const run = this.writeChain.then(() => atomicWriteFile(this.file, snapshot));
    this.writeChain = run.catch((err) => console.error(`[store] write failed: ${errMsg(err)}`));
    return run;
  }

  getStudent(studentId: string): StudentState | null {
    const s = this.state.students[studentId];
    return s ? clone(s) : null;
  }

  getAllStudents(): Record<string, StudentState> {
    return clone(this.state.students);
  }

  getAttempt(studentId: string, attemptId: string): Attempt | null {
    const a = this.findAttempt(studentId, attemptId);
    return a ? clone(a) : null;
  }

  stats() {
    const counts: Partial<Record<MemoryStatus, number>> = {};
    for (const s of Object.values(this.state.students)) {
      for (const a of s.attempts) counts[a.memoryStatus] = (counts[a.memoryStatus] ?? 0) + 1;
    }
    return {
      students: Object.keys(this.state.students).length,
      attempts: counts,
      file: this.file,
    };
  }

  private findAttempt(studentId: string, attemptId: string): Attempt | undefined {
    return this.state.students[studentId]?.attempts.find((a) => a.id === attemptId);
  }

  async ensureStudent(studentId: string): Promise<StudentState> {
    const existing = this.state.students[studentId];
    if (existing) return clone(existing);
    if (
      !this.reconstructTried.has(studentId) &&
      !this.forgetting.has(studentId) &&
      this.mem.is_geniffy_configured()
    ) {
      this.reconstructTried.add(studentId);
      try {
        return await this.reconstructStudentFromGeniffy(studentId);
      } catch (err) {
        console.error(`[store] reconstruction for ${studentId} failed: ${errMsg(err)}`);
      }
    }
    return { id: studentId, attempts: [], misconceptions: {} };
  }

  async seedStudentIfEmpty(student: StudentState): Promise<void> {
    if (!this.state.students[student.id]) {
      this.state.students[student.id] = clone(student);
      await this.persist();
    }
  }

  async resetAllLocal(seedStudents: Record<string, StudentState>): Promise<void> {
    this.state = {
      version: 1,
      updatedAt: new Date().toISOString(),
      students: clone(seedStudents),
    };
    this.reconstructTried.clear();
    await this.persist();
  }

  async recordAttempt(
    studentId: string,
    input: AttemptInput
  ): Promise<{ attempt: Attempt; mastered: string | null }> {
    if (this.forgetting.has(studentId)) {
      throw new StoreConflictError("forget in progress for this student");
    }
    const student = (this.state.students[studentId] ??= {
      id: studentId,
      attempts: [],
      misconceptions: {},
    });
    const createdAt = input.saidAt
      ? new Date(
          /^\d{4}-\d{2}-\d{2}$/.test(input.saidAt) ? `${input.saidAt}T10:00:00+05:30` : input.saidAt
        ).toISOString()
      : new Date().toISOString();

    const attempt: Attempt = {
      id: randomUUID(),
      studentId,
      questionId: input.questionId,
      topic: input.topic,
      questionText: input.questionText,
      answer: input.answer,
      reasoning: input.reasoning,
      correct: input.correct,
      ...(input.confidence ? { confidence: input.confidence } : {}),
      targetMisconception: input.targetMisconception,
      misconception: input.correct ? null : input.misconception ?? input.targetMisconception,
      createdAt,
      geniffyMemoryIds: [],
      memoryStatus: "pending_write",
      tries: 0,
    };

    student.attempts.push(attempt);
    const mastered = applyMastery(student, attempt);
    if (mastered) this.markCorrectionPending(student, mastered);
    await this.persist();
    this.kick(studentId, attempt.id, () => this.writeAttempt(studentId, attempt.id));
    return { attempt: clone(attempt), mastered };
  }

  private markCorrectionPending(student: StudentState, tag: string): void {
    const at = new Date().toISOString();
    for (const a of student.attempts) {
      if (a.misconception === tag && a.memoryStatus !== "corrected") {
        a.memoryStatus = "correction_pending";
        a.correctionRequestedAt = at;
        a.tries = 0;
        delete a.nextTryAt;
      }
    }
  }

  private kick(studentId: string, attemptId: string, job: () => Promise<void>): void {
    if (this.busy.has(attemptId)) return;
    this.busy.add(attemptId);
    const p = job()
      .catch((err) => console.error(`[store] job ${attemptId} crashed: ${errMsg(err)}`))
      .finally(() => {
        this.busy.delete(attemptId);
        this.inflight.get(studentId)?.delete(p);
      });
    let set = this.inflight.get(studentId);
    if (!set) this.inflight.set(studentId, (set = new Set()));
    set.add(p);
  }

  tick(): Promise<void> {
    if (this.ticking) return this.ticking;
    this.ticking = this.runTick().finally(() => (this.ticking = null));
    return this.ticking;
  }

  private async runTick(): Promise<void> {
    if (!this.mem.is_geniffy_configured()) return;
    const now = Date.now();
    const jobs: [string, string][] = [];
    for (const s of Object.values(this.state.students)) {
      if (this.forgetting.has(s.id)) continue;
      for (const a of s.attempts) {
        if (ACTIVE_STATUSES.has(a.memoryStatus) && (a.nextTryAt ?? 0) <= now && !this.busy.has(a.id)) {
          jobs.push([s.id, a.id]);
        }
      }
    }
    for (const [sid, aid] of jobs.slice(0, MAX_JOBS_PER_TICK)) {
      if (this.forgetting.has(sid) || this.busy.has(aid)) continue;
      this.busy.add(aid);
      const p = this.advance(sid, aid).finally(() => this.busy.delete(aid));
      let set = this.inflight.get(sid);
      if (!set) this.inflight.set(sid, (set = new Set()));
      set.add(p);
      try {
        await p;
      } catch (err) {
        console.error(`[store] reconcile ${aid} crashed: ${errMsg(err)}`);
      } finally {
        set.delete(p);
      }
    }
  }

  private async advance(studentId: string, attemptId: string): Promise<void> {
    const a = this.findAttempt(studentId, attemptId);
    if (!a) return;
    switch (a.memoryStatus) {
      case "pending_write":
        return this.writeAttempt(studentId, attemptId);
      case "reading":
        return this.pollReading(studentId, attemptId);
      case "correction_pending":
        return this.runCorrection(studentId, attemptId);
    }
  }

  private fail(a: Attempt, err: unknown, terminal: MemoryStatus | null = "failed"): void {
    a.tries += 1;
    a.lastError = errMsg(err);
    if (terminal && (a.tries >= MAX_TRIES || !this.mem.isRetryable(err))) {
      a.memoryStatus = terminal;
      delete a.nextTryAt;
    } else {
      a.nextTryAt = Date.now() + Math.min(60_000, 2000 * 2 ** a.tries);
    }
  }

  private async writeAttempt(studentId: string, attemptId: string): Promise<void> {
    const a = this.findAttempt(studentId, attemptId);
    if (!a || a.geniffySourceId || this.forgetting.has(studentId)) return;
    if (!this.mem.is_geniffy_configured()) return;
    const externalId = `attempt:${a.id}`;
    let src: SourceRecord | null = null;
    try {
      if (a.tries > 0) src = await this.mem.find_source_by_external_id(studentId, externalId);
      src ??= await this.mem.remember(studentId, this.mem.buildAttemptMessage(a), {
        externalId,
        saidAt: a.createdAt,
        title: `Attempt on ${a.questionId}`,
        labels: {
          kind: "attempt",
          attempt_id: a.id,
          question_id: a.questionId,
          exam: findQuestion(a.questionId)?.examId ?? "madhyamik",
          subject: findQuestion(a.questionId)?.subjectId ?? "mathematics",
          chapter: findQuestion(a.questionId)?.chapterId ?? "general",
          topic: a.topic,
          correct: a.correct,
          targets: a.targetMisconception ?? "none",
          misconception: a.misconception ?? "none",
          ...memoryModule.confidenceLabels(a.correct, a.confidence),
        },
      });
    } catch (err) {
      const cur = this.findAttempt(studentId, attemptId);
      if (!cur) return;
      this.fail(cur, err, cur.memoryStatus === "pending_write" ? "failed" : null);
      await this.persist();
      return;
    }
    const cur = this.findAttempt(studentId, attemptId);
    if (!cur) return;
    cur.geniffySourceId = src.id;
    cur.tries = 0;
    delete cur.nextTryAt;
    delete cur.lastError;
    if (cur.memoryStatus === "pending_write") {
      cur.memoryStatus = src.status === "failed" ? "failed" : "reading";
    }
    await this.persist();
  }

  private async pollReading(studentId: string, attemptId: string): Promise<void> {
    const a = this.findAttempt(studentId, attemptId);
    if (!a?.geniffySourceId) {
      if (a) a.memoryStatus = "pending_write";
      return;
    }
    const sourceId = a.geniffySourceId;
    try {
      const src = await this.mem.wait_source_short(studentId, sourceId, this.waitMs);
      let ids: number[] = [];
      if (src.status === "learned") {
        ids = await this.mem.resolve_memories_for_source(studentId, sourceId);
      }
      const cur = this.findAttempt(studentId, attemptId);
      if (!cur) return;
      if (src.status === "learned") {
        cur.geniffyMemoryIds = ids;
        if (cur.memoryStatus === "reading") cur.memoryStatus = "learned";
      } else if (src.status === "failed") {
        cur.lastError = "extraction failed";
        if (cur.memoryStatus === "reading") cur.memoryStatus = "failed";
      } else {
        cur.nextTryAt = Date.now() + this.intervalMs;
        return;
      }
      await this.persist();
    } catch (err) {
      const cur = this.findAttempt(studentId, attemptId);
      if (!cur) return;
      this.fail(cur, err);
      await this.persist();
    }
  }

  private async runCorrection(studentId: string, attemptId: string): Promise<void> {
    const a = this.findAttempt(studentId, attemptId);
    const student = this.state.students[studentId];
    if (!a || !student) return;
    const tag = a.misconception;
    const m = tag ? student.misconceptions[tag] : undefined;
    if (!tag || !m || m.status !== "mastered") {
      a.memoryStatus = a.geniffyMemoryIds.length
        ? "learned"
        : a.geniffySourceId
          ? "reading"
          : "pending_write";
      await this.persist();
      return;
    }
    const requestedAt = Date.parse(a.correctionRequestedAt ?? a.createdAt);
    const graceOver =
      Date.now() - requestedAt > CORRECTION_EXTRACTION_GRACE_MS || a.tries >= MAX_TRIES;

    if (!a.geniffySourceId && !graceOver) return this.writeAttempt(studentId, attemptId);

    const note = masteryNote(tag, m, a.questionId);
    try {
      let ids: number[] = [];
      if (a.geniffySourceId) {
        const src = await this.mem.wait_source_short(studentId, a.geniffySourceId, this.waitMs);
        if (src.status !== "learned" && src.status !== "failed" && !graceOver) {
          a.nextTryAt = Date.now() + this.intervalMs;
          return;
        }
        if (src.status === "learned") {
          ids = await this.mem.resolve_memories_for_source(studentId, a.geniffySourceId, tag);
        }
      }
      ids = [...new Set([...a.geniffyMemoryIds, ...ids])];
      const todo = ids.filter((id) => !m.correctedMemoryIds.includes(id));

      if (ids.length === 0) {
        await this.ensureFallbackNote(studentId, tag, note);
      } else if (todo.length) {
        const res = await this.mem.correct_misconception_memories(studentId, todo, note);
        const done = [...res.corrected, ...res.missing];
        const curM = this.state.students[studentId]?.misconceptions[tag];
        if (curM) curM.correctedMemoryIds = [...new Set([...curM.correctedMemoryIds, ...done])];
        if (res.failed.length) {
          const cur = this.findAttempt(studentId, attemptId);
          if (!cur) return;
          cur.geniffyMemoryIds = ids;
          this.fail(
            cur,
            new Error(res.failed.map((f) => `${f.id}: ${f.error}`).join("; ")),
            null
          );
          if (cur.tries >= MAX_TRIES || res.failed.every((f) => !f.retryable)) {
            await this.ensureFallbackNote(studentId, tag, note);
            this.finishCorrection(studentId, attemptId, ids, note);
          }
          await this.persist();
          return;
        }
      }
      this.finishCorrection(studentId, attemptId, ids, note);
      await this.persist();
    } catch (err) {
      const cur = this.findAttempt(studentId, attemptId);
      if (!cur) return;
      this.fail(cur, err, null);
      await this.persist();
    }
  }

  private finishCorrection(
    studentId: string,
    attemptId: string,
    ids: number[],
    note: string
  ): void {
    const cur = this.findAttempt(studentId, attemptId);
    if (!cur || cur.memoryStatus !== "correction_pending") return;
    cur.geniffyMemoryIds = ids;
    cur.correctionNote = note;
    cur.memoryStatus = "corrected";
    cur.tries = 0;
    delete cur.nextTryAt;
    delete cur.lastError;
  }

  private async ensureFallbackNote(studentId: string, tag: string, note: string): Promise<void> {
    const m = this.state.students[studentId]?.misconceptions[tag];
    if (!m || m.fallbackNoteSourceId) return;
    const externalId = `mastery:${tag}:${m.masteredAt ?? "unknown"}`;
    const src =
      (await this.mem.find_source_by_external_id(studentId, externalId)) ??
      (await this.mem.remember(studentId, note, {
        externalId,
        saidAt: new Date(),
        title: `Mastered ${tag}`,
        labels: {
          kind: "mastery_note",
          misconception: tag,
          mastered_at: m.masteredAt ?? "",
          exam: MISCONCEPTIONS[tag]?.examId ?? "madhyamik",
          subject: MISCONCEPTIONS[tag]?.subjectId ?? "mathematics",
          chapter: MISCONCEPTIONS[tag]?.chapterId ?? "general",
        },
      }));
    const cur = this.state.students[studentId]?.misconceptions[tag];
    if (cur) cur.fallbackNoteSourceId = src.id;
  }

  // ---- teacher override ---------------------------------------------------

  /**
   * Teacher override: put a mastered (or never-seen) misconception back to
   * active with streak 0, persist atomically, then (when Geniffy is configured)
   * record an explicit teacher observation in the student's space.
   * Attempts are never modified.
   */
  async reopenMisconception(
    studentId: string,
    misconceptionId: string,
    note = "",
    opts: { by?: string } = {}
  ): Promise<{ student: StudentState; observation: TeacherObservation }> {
    if (this.forgetting.has(studentId)) {
      throw new StoreConflictError("forget in progress for this student");
    }
    const at = new Date().toISOString();
    const student = (this.state.students[studentId] ??= {
      id: studentId,
      attempts: [],
      misconceptions: {},
    });
    const previousStatus = student.misconceptions[misconceptionId]?.status ?? "none";
    reopenMastery(touchMastery(student, misconceptionId, at), at);

    const observation: TeacherObservation = {
      id: randomUUID(),
      misconceptionId,
      note: note.trim().slice(0, 500),
      by: opts.by ?? "teacher",
      createdAt: at,
      previousStatus,
      memoryStatus: this.mem.is_geniffy_configured() ? "pending_write" : "local_only",
    };
    (student.observations ??= []).push(observation);
    await this.persist();

    if (observation.memoryStatus === "pending_write") {
      const job = this.saveObservation(studentId, observation.id);
      this.track(studentId, job);
      await job;
    }
    return {
      student: clone(this.state.students[studentId] ?? student),
      observation: clone(this.findObservation(studentId, observation.id) ?? observation),
    };
  }

  private findObservation(studentId: string, id: string): TeacherObservation | undefined {
    return this.state.students[studentId]?.observations?.find((o) => o.id === id);
  }

  private async saveObservation(studentId: string, observationId: string): Promise<void> {
    const obs = this.findObservation(studentId, observationId);
    if (!obs) return;
    try {
      const src = await this.mem.remember(studentId, teacherObservationMessage(obs), {
        externalId: `teacher_obs:${obs.id}`,
        saidAt: obs.createdAt,
        title: `Teacher observation: ${obs.misconceptionId}`,
        labels: {
          kind: "teacher_observation",
          misconception: obs.misconceptionId,
          observation_id: obs.id,
          by: obs.by,
        },
      });
      const cur = this.findObservation(studentId, observationId);
      if (!cur) return;
      cur.geniffySourceId = src.id;
      cur.memoryStatus = "saved";
      delete cur.lastError;
    } catch (err) {
      const cur = this.findObservation(studentId, observationId);
      if (!cur) return;
      cur.memoryStatus = "failed";
      cur.lastError = errMsg(err);
    }
    await this.persist();
  }

  private track(studentId: string, p: Promise<unknown>): void {
    let set = this.inflight.get(studentId);
    if (!set) this.inflight.set(studentId, (set = new Set()));
    set.add(p);
    p.finally(() => set!.delete(p)).catch(() => {});
  }

  /** Adds/replaces local student records (seed script). Other students are untouched. */
  async upsertStudents(students: Record<string, StudentState>, opts: { overwrite?: boolean } = {}) {
    const written: string[] = [];
    for (const [id, s] of Object.entries(students)) {
      if (this.forgetting.has(id)) continue;
      if (!opts.overwrite && this.state.students[id]) continue;
      this.state.students[id] = clone(s);
      written.push(id);
    }
    if (written.length) await this.persist();
    return written;
  }

  // ---- forget -------------------------------------------------------------

  /**
   * Erase a student. With Geniffy configured, the remote space is deleted first and
   * local data only goes once that succeeded (a failure keeps everything and throws).
   * Without Geniffy there is no remote side this app can reach: local data is erased
   * and the result says the remote space was skipped.
   */
  async forgetStudent(
    studentId: string,
    /** a deleted account: the local record goes even when Geniffy can't be reached */
    opts: { bestEffort?: boolean } = {}
  ): Promise<{ remote: "forgotten" | "skipped_unconfigured" | "failed" }> {
    if (this.forgetting.has(studentId)) throw new StoreConflictError("forget already in progress");
    this.forgetting.add(studentId);
    const configured = this.mem.is_geniffy_configured();
    try {
      await Promise.allSettled([...(this.inflight.get(studentId) ?? [])]);
      let failed = false;
      if (configured) {
        try {
          await this.mem.forget(studentId);
        } catch (err) {
          if (!opts.bestEffort) throw err;
          failed = true;
          console.error(`[store] the Geniffy space of a deleted account was not erased: ${errMsg(err)}`);
        }
      }
      delete this.state.students[studentId];
      this.inflight.delete(studentId);
      this.reconstructTried.add(studentId);
      await this.persist();
      return { remote: failed ? "failed" : configured ? "forgotten" : "skipped_unconfigured" };
    } finally {
      this.forgetting.delete(studentId);
    }
  }

  // ---- reconstruction & sync ----------------------------------------------

  /**
   * Rebuild a student from Geniffy, merged with whatever is still held locally:
   * local attempts keep their literal answer/reasoning and job status, local-only
   * attempts (not yet saved) are kept, and mastery is replayed in time order over
   * attempts, mastery notes and teacher observations.
   */
  private async buildStudentFromGeniffy(studentId: string) {
    const [sources, memories, summary] = await Promise.all([
      this.mem.list_all_sources(studentId),
      this.mem.list_all_memories(studentId),
      this.mem
        .recall(studentId, "Which maths misconceptions does this student still have, and which have they mastered?")
        .catch(() => ""),
    ]);
    const local = this.state.students[studentId];
    const now = new Date().toISOString();
    const memsBySource = new Map<string, MemoryRecord[]>();
    for (const mm of memories) {
      if (!mm.sourceId || !isActive(mm)) continue;
      const list = memsBySource.get(mm.sourceId) ?? [];
      list.push(mm);
      memsBySource.set(mm.sourceId, list);
    }
    const tagOf = (v: string | undefined) => (v && v !== "none" ? v : null);
    const localAttempts = new Map((local?.attempts ?? []).map((a) => [a.id, a]));

    // 1. attempts (remote, enriched with local literal text + job state)
    const remoteAttempts: Attempt[] = sources
      .filter((x) => x.labels.kind === "attempt" && x.labels.attempt_id)
      .map((s) => {
        const mems = memsBySource.get(s.id) ?? [];
        const loc = localAttempts.get(s.labels.attempt_id!);
        const remote: Attempt = {
          id: s.labels.attempt_id!,
          studentId,
          questionId: s.labels.question_id ?? "unknown",
          topic: s.labels.topic ?? "unknown",
          questionText: s.title ?? "",
          answer: "",
          reasoning: "",
          correct: s.labels.correct === "true",
          ...(s.labels.confidence === "sure" || s.labels.confidence === "unsure" ? { confidence: s.labels.confidence } : {}),
          targetMisconception: tagOf(s.labels.targets) ?? tagOf(s.labels.misconception),
          misconception: tagOf(s.labels.misconception),
          createdAt: s.saidAt ?? new Date(0).toISOString(),
          geniffySourceId: s.id,
          geniffyMemoryIds: mems.map((x) => x.id),
          memoryStatus: s.status === "learned" ? "learned" : s.status === "failed" ? "failed" : "reading",
          tries: 0,
          reconstructed: true,
        };
        if (!loc) return remote;
        return {
          ...remote,
          ...loc,
          geniffySourceId: loc.geniffySourceId ?? remote.geniffySourceId,
          geniffyMemoryIds: loc.geniffyMemoryIds.length ? loc.geniffyMemoryIds : remote.geniffyMemoryIds,
          memoryStatus: loc.memoryStatus === "pending_write" ? remote.memoryStatus : loc.memoryStatus,
          reconstructed: false,
        };
      });
    const remoteIds = new Set(remoteAttempts.map((a) => a.id));
    const attempts = [...remoteAttempts, ...(local?.attempts ?? []).filter((a) => !remoteIds.has(a.id)).map(clone)].sort(
      (a, b) => a.createdAt.localeCompare(b.createdAt)
    );

    // 2. teacher observations (remote + local, by id)
    const observations = new Map<string, TeacherObservation>();
    for (const o of local?.observations ?? []) observations.set(o.id, clone(o));
    for (const s of sources.filter((x) => x.labels.kind === "teacher_observation" && x.labels.misconception)) {
      const id = s.labels.observation_id || s.id;
      const existing = observations.get(id);
      observations.set(id, {
        id,
        misconceptionId: s.labels.misconception!,
        note: existing?.note ?? "",
        by: s.labels.by ?? existing?.by ?? "teacher",
        createdAt: existing?.createdAt ?? s.saidAt ?? now,
        previousStatus: existing?.previousStatus ?? "mastered",
        geniffySourceId: s.id,
        memoryStatus: "saved",
      });
    }

    // 3. replay mastery in time order
    const student: StudentState = {
      id: studentId,
      attempts,
      misconceptions: {},
      observations: [...observations.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      reconstructedAt: now,
      summary: summary || local?.summary,
    };
    const events: ReplayEvent[] = [
      ...attempts.map((a) => ({ at: a.createdAt, order: 0, kind: "attempt" as const, attempt: a })),
      ...sources
        .filter((x) => x.labels.kind === "mastery_note" && x.labels.misconception)
        .map((n) => ({
          at: n.saidAt ?? now,
          order: 1,
          kind: "mastery_note" as const,
          tag: n.labels.misconception!,
          masteredAt: n.labels.mastered_at || n.saidAt || now,
          sourceId: n.id,
        })),
      ...student.observations!.map((o) => ({
        at: o.createdAt,
        order: 2,
        kind: "teacher_observation" as const,
        tag: o.misconceptionId,
      })),
    ];
    replayMastery(student, events);
    for (const [tag, m] of Object.entries(student.misconceptions)) {
      const prev = local?.misconceptions[tag];
      if (prev) m.correctedMemoryIds = [...new Set([...prev.correctedMemoryIds, ...m.correctedMemoryIds])];
    }

    // 4. mastered misconceptions: done if no live memory remains and a correction exists, else queue
    for (const m of Object.values(student.misconceptions)) {
      if (m.status !== "mastered") continue;
      const hasCorrection =
        !!m.fallbackNoteSourceId ||
        memories.some((x) => isActive(x) && x.text.includes(CORRECTED_MARKER) && x.text.includes(`"${m.tag}"`));
      // memories.correct() files its replacement memories under the same source, dated at
      // correction time (after mastery). Those are the correction, not a live mistake:
      // counting them re-queued the attempt on every cold start and re-corrected the correction.
      const masteredAt = m.masteredAt ?? "";
      const isCorrectionResult = (x: MemoryRecord) =>
        !!x.saidAt &&
        !!masteredAt &&
        (masteredAt.includes("T") ? Date.parse(x.saidAt) >= Date.parse(masteredAt) : x.saidAt.slice(0, 10) > masteredAt.slice(0, 10));
      for (const a of student.attempts.filter((x) => x.misconception === m.tag)) {
        if (a.memoryStatus === "corrected" || a.memoryStatus === "correction_pending") continue;
        const live = (memsBySource.get(a.geniffySourceId ?? "") ?? []).filter((x) => !isCorrectionResult(x));
        if (live.length === 0 && hasCorrection) {
          a.memoryStatus = "corrected";
        } else if (a.geniffySourceId) {
          a.memoryStatus = "correction_pending";
          a.correctionRequestedAt = now;
        }
      }
    }
    return { student, remoteSourceCount: sources.length };
  }

  async reconstructStudentFromGeniffy(studentId: string): Promise<StudentState> {
    const { student } = await this.buildStudentFromGeniffy(studentId);
    if (this.forgetting.has(studentId)) {
      throw new StoreConflictError("forget in progress for this student");
    }
    this.state.students[studentId] = student;
    await this.persist();
    return clone(student);
  }

  /**
   * Teacher "Sync from Geniffy": refresh many students with bounded concurrency.
   * A student whose space is empty keeps their local record (never wiped).
   */
  async syncStudentsFromGeniffy(studentIds: string[], opts: { concurrency?: number } = {}): Promise<SyncReport> {
    if (!this.mem.is_geniffy_configured()) {
      return { skipped: true, reason: "GENIFFY_API_KEY is not set", results: [] };
    }
    const results = await mapLimit(studentIds, opts.concurrency ?? 3, async (studentId): Promise<SyncResult> => {
      if (this.forgetting.has(studentId)) return { studentId, status: "skipped", attempts: 0 };
      try {
        const { student, remoteSourceCount } = await this.buildStudentFromGeniffy(studentId);
        if (remoteSourceCount === 0) {
          return { studentId, status: "kept_local", attempts: this.state.students[studentId]?.attempts.length ?? 0 };
        }
        if (this.forgetting.has(studentId)) return { studentId, status: "skipped", attempts: 0 };
        this.state.students[studentId] = student;
        return { studentId, status: "refreshed", attempts: student.attempts.length };
      } catch (err) {
        return { studentId, status: "error", attempts: 0, error: errMsg(err) };
      }
    });
    if (results.some((r) => r.status === "refreshed")) await this.persist();
    return { skipped: false, results };
  }
}

export interface SyncResult {
  studentId: string;
  status: "refreshed" | "kept_local" | "skipped" | "error";
  attempts: number;
  error?: string;
}

export interface SyncReport {
  skipped: boolean;
  reason?: string;
  results: SyncResult[];
}

type ReplayEvent =
  | { at: string; order: number; kind: "attempt"; attempt: Attempt }
  | { at: string; order: number; kind: "mastery_note"; tag: string; masteredAt: string; sourceId: string }
  | { at: string; order: number; kind: "teacher_observation"; tag: string };

function replayMastery(student: StudentState, events: ReplayEvent[]): void {
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at) || a.order - b.order);
  for (const e of sorted) {
    if (e.kind === "attempt") {
      applyMastery(student, e.attempt);
    } else if (e.kind === "mastery_note") {
      const m = touchMastery(student, e.tag, e.at);
      m.status = "mastered";
      m.streak = m.required;
      m.masteredAt = e.masteredAt;
      m.fallbackNoteSourceId = e.sourceId;
    } else {
      reopenMastery(touchMastery(student, e.tag, e.at), e.at);
    }
  }
}

function teacherObservationMessage(o: TeacherObservation): string {
  const date = o.createdAt.slice(0, 10);
  return [
    `Class teacher's observation on ${date}: the student still shows the "${o.misconceptionId}" mistake, so it has been reopened for practice.`,
    o.note ? `Teacher's note: "${o.note}"` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Runs `fn` over `items` with at most `limit` in flight; results keep input order. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]!, i);
    }
  });
  await Promise.all(workers);
  return out;
}

export class StoreConflictError extends Error {
  override name = "StoreConflictError";
}

let defaultStore: CohortStore | null = null;

export function getStore(): CohortStore {
  return (defaultStore ??= new CohortStore());
}
