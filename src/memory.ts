/**
 * The ONLY module in Shikkhok that imports "geniffy".
 *
 * Rules enforced here:
 *  - one shared root client per process; every read/write goes through a
 *    space-bound client (`.space(...)`), checked at runtime;
 *  - truth-only saving: only the student's own words (question, answer,
 *    literal reasoning) or app-verified facts are written as role "user";
 *  - every SDK call has a timeout and logs X-Request-ID on GeniffyError;
 *  - the batch space can never be forgotten through this module.
 */
import {
  APIConnectionError,
  AuthenticationError,
  BadRequestError,
  Geniffy,
  GeniffyError,
  NotFoundError,
  RateLimitError,
  UsageLimitError,
} from "geniffy";

export const BATCH_SPACE_ID = "batch_madhyamik_2026";
export const STUDENT_SPACE_PREFIX = "student_";
export const IST_TIMEZONE = "+05:30";

const READ_TIMEOUT_MS = 12_000;
const WRITE_TIMEOUT_MS = 12_000;
const FORGET_TIMEOUT_MS = 20_000;
const MAX_CORRECTION_CHARS = 2000;
const MAX_MESSAGE_CHARS = 8000;
const MAX_MEMORY_QUESTION_CHARS = 400;
const BRIEFING_BUDGET_CHARS = 2400;
const PAGE_SIZE = 100;
const MAX_PAGES = 20;

export class MemoryUnavailableError extends Error {
  override name = "MemoryUnavailableError";
}

export class MemoryTimeoutError extends Error {
  override name = "MemoryTimeoutError";
  constructor(
    readonly op: string,
    readonly ms: number
  ) {
    super(`[memory] ${op} timed out after ${ms}ms`);
  }
}

interface LastError {
  op: string;
  message: string;
  status?: number;
  code?: string;
  requestId?: string;
  at: string;
}

const statusState = {
  lastOkAt: null as string | null,
  lastError: null as LastError | null,
  calls: 0,
  failures: 0,
  /** the SDK call that finished last (success or failure) and how long it really took */
  lastOp: null as string | null,
  lastLatencyMs: null as number | null,
};

export function is_geniffy_configured(): boolean {
  return Boolean(process.env.GENIFFY_API_KEY?.trim());
}

/**
 * Status for the UI / health check. Contains no secrets: API keys, bearer tokens
 * and key-like query params are redacted from every stored error message.
 */
export function get_geniffy_status() {
  const e = statusState.lastError;
  return {
    configured: is_geniffy_configured(),
    region: process.env.GENIFFY_REGION || "in",
    batchSpaceId: BATCH_SPACE_ID,
    calls: statusState.calls,
    failures: statusState.failures,
    lastOp: statusState.lastOp,
    lastLatencyMs: statusState.lastLatencyMs,
    lastOkAt: statusState.lastOkAt,
    lastError: e
      ? {
          op: e.op,
          message: e.message,
          status: e.status ?? null,
          code: e.code ?? null,
          requestId: e.requestId ?? null,
          at: e.at,
        }
      : null,
    /** X-Request-ID of the last failed Geniffy call, to look up in the Geniffy app's Requests view */
    lastRequestId: e?.requestId ?? null,
  };
}

/** Removes configured API keys, bearer tokens and key-like query params from a message. */
export function redactSecrets(text: string): string {
  let out = String(text ?? "");
  const names = ["GENIFFY_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY", "SESSION_SECRET"];
  // plus the key the client was built with: a slow call can still fail after the variable has changed
  for (const secret of [...names.map((name) => process.env[name]), cachedApiKey]) {
    const v = secret?.trim();
    if (v && v.length >= 6) out = out.split(v).join("[redacted]");
  }
  return out
    .replace(/(bearer\s+)[^\s"']+/gi, "$1[redacted]")
    .replace(/([?&](?:key|api_key|apikey|token|access_token)=)[^&\s"']+/gi, "$1[redacted]")
    .slice(0, 500);
}

function logError(op: string, err: unknown): void {
  // "not found" is an expected answer (e.g. externalId lookups), not a failure
  if (isNotFound(err)) return;
  statusState.failures++;
  if (err instanceof GeniffyError) {
    const e = err as GeniffyError & { status?: number; code?: string; requestId?: string };
    const message = redactSecrets(e.message);
    console.error(
      `[geniffy] ${op} failed: ${e.name} status=${e.status ?? "?"} code=${e.code ?? "?"} ` +
        `X-Request-ID=${e.requestId ?? "n/a"} - ${message}`
    );
    statusState.lastError = {
      op,
      message,
      status: e.status,
      code: e.code,
      requestId: e.requestId,
      at: new Date().toISOString(),
    };
  } else {
    const message = redactSecrets(err instanceof Error ? err.message : String(err));
    console.error(`[geniffy] ${op} failed: ${message}`);
    statusState.lastError = { op, message, at: new Date().toISOString() };
  }
}

async function guard<T>(op: string, ms: number, fn: () => Promise<T>): Promise<T> {
  statusState.calls++;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const startedAt = performance.now();
  const call = fn();
  call.catch(() => {}); // prevent unhandled rejection if timeout wins
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new MemoryTimeoutError(op, ms)), ms);
  });
  try {
    const out = await Promise.race([call, timeout]);
    statusState.lastOkAt = new Date().toISOString();
    return out;
  } catch (err) {
    logError(op, err);
    throw err;
  } finally {
    clearTimeout(timer);
    statusState.lastOp = op;
    statusState.lastLatencyMs = Math.round(performance.now() - startedAt);
  }
}

export function isNotFound(err: unknown): boolean {
  return err instanceof NotFoundError;
}

export function isRetryable(err: unknown): boolean {
  if (
    err instanceof MemoryTimeoutError ||
    err instanceof APIConnectionError ||
    err instanceof RateLimitError
  ) {
    return true;
  }
  if (
    err instanceof AuthenticationError ||
    err instanceof UsageLimitError ||
    err instanceof BadRequestError ||
    err instanceof NotFoundError ||
    err instanceof MemoryUnavailableError
  ) {
    return false;
  }
  if (err instanceof GeniffyError) {
    const s = (err as { status?: number }).status;
    return s === undefined || s >= 500;
  }
  return true;
}

let root: Geniffy | null = null;
let cachedApiKey: string | undefined;
const spaces = new Map<string, Geniffy>();

function rootClient(): Geniffy {
  const apiKey = process.env.GENIFFY_API_KEY?.trim();
  if (!apiKey) throw new MemoryUnavailableError("GENIFFY_API_KEY is not set");
  if (!root || cachedApiKey !== apiKey) {
    root = new Geniffy({ apiKey });
    cachedApiKey = apiKey;
    spaces.clear();
  }
  return root;
}

const USER_ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/;

export function studentSpaceId(userId: string): string {
  const clean = userId.trim().toLowerCase();
  if (!USER_ID_RE.test(clean) || clean === BATCH_SPACE_ID || clean.startsWith("batch_")) {
    throw new Error(`[memory] invalid user id: "${userId}"`);
  }
  return `${STUDENT_SPACE_PREFIX}${clean}`;
}

function assertBound(mem: Geniffy, expected: string): Geniffy {
  const boundSpace = (mem as unknown as { boundSpace?: string | null }).boundSpace;
  if (!boundSpace) {
    throw new Error("[memory] refusing to use a Geniffy client that is not bound to a space");
  }
  if (boundSpace !== expected) {
    throw new Error("[memory] client bound to the wrong space");
  }
  return mem;
}

function bound(spaceId: string): Geniffy {
  let mem = spaces.get(spaceId);
  if (!mem) {
    mem = rootClient().space(spaceId);
    spaces.set(spaceId, mem);
  }
  return assertBound(mem, spaceId);
}

/** Space-bound client for one student: `student_<id>`. */
export function space_for(user_id: string): Geniffy {
  return bound(studentSpaceId(user_id));
}

function batch_space(): Geniffy {
  return bound(BATCH_SPACE_ID);
}

export type SourceStatus = "reading" | "learned" | "failed" | "waiting";

export interface SourceRecord {
  id: string;
  status: SourceStatus | string;
  title: string | null;
  externalId: string | null;
  labels: Record<string, string>;
  saidAt: string | null;
}

export interface MemoryRecord {
  id: number;
  text: string;
  kind: string;
  status: string;
  saidAt: string | null;
  sourceId: string | null;
  sourceLabels: Record<string, string>;
}

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

function toLabels(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (v && typeof v === "object") {
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (val !== null && val !== undefined) out[k] = String(val);
    }
  }
  return out;
}

export function normalizeSource(raw: unknown): SourceRecord {
  const s = (raw ?? {}) as Record<string, unknown>;
  return {
    id: String(s.id ?? ""),
    status: str(s.status) ?? "waiting",
    title: str(s.title),
    externalId: str(s.externalId) ?? str(s.external_id),
    labels: toLabels(s.labels),
    saidAt: str(s.saidAt) ?? str(s.said_at) ?? str(s.added_at) ?? str(s.created_at),
  };
}

function normalizeMemory(raw: unknown): MemoryRecord {
  const m = (raw ?? {}) as Record<string, unknown>;
  const src = (m.source ?? null) as Record<string, unknown> | null;
  return {
    id: Number(m.id),
    text: typeof m.text === "string" ? m.text : "",
    kind: str(m.kind) ?? "",
    status: str(m.status) ?? "",
    saidAt: str(m.said_at) ?? str(m.date),
    sourceId: src ? str(src.id) : null,
    sourceLabels: toLabels(src?.labels),
  };
}

/**
 * Statuses that still count as something Geniffy believes. "corroborated" is not in the SDK docs
 * and only export() returns it (list() leaves it out); we count it as active. "conflicted" is
 * export()'s name for what list() calls "clash". Everything else (struck, superseded, …) is retired.
 */
const ACTIVE_STATUSES = new Set(["", "current", "clash", "conflicted", "corroborated"]);
export const isActiveMemory = (m: MemoryRecord) => ACTIVE_STATUSES.has(m.status);

/** Geniffy found another memory that contradicts this one ("clash" from list() / get(), "conflicted" from export()). */
export const isClashMemory = (m: Pick<MemoryRecord, "status">) => m.status === "clash" || m.status === "conflicted";

/**
 * Neutralize anything that could open/close a <memory> block (case/whitespace insensitive)
 * while keeping normal math like "x < 5 and y > 2" intact.
 */
export function sanitizeForMemoryTag(text: string): string {
  return String(text ?? "")
    .replace(/\u0000/g, "")
    .replace(/<(\s*\/?\s*memory\b)/gi, "&lt;$1")
    .replace(/(\/?\s*memory\b[^<>]*?)>/gi, "$1&gt;");
}

export function wrapMemoryBlock(text: string, scope = "student"): string {
  return `<memory scope="${scope}">\n${sanitizeForMemoryTag(text)}\n</memory>`;
}

export interface AttemptMessageInput {
  questionId: string;
  questionText: string;
  answer: string;
  reasoning: string;
}

/** Literal content saved for an attempt: student's question, answer, and reasoning only. */
export function buildAttemptMessage(a: AttemptMessageInput): string {
  const reasoning = a.reasoning.trim() || "(no reasoning given)";
  return [
    `Question ${a.questionId}: ${a.questionText.trim()}`,
    `My answer: ${a.answer.trim()}`,
    `My reasoning: ${reasoning}`,
  ]
    .join("\n")
    .slice(0, MAX_MESSAGE_CHARS);
}

export function deterministicLabels(
  labels: Record<string, string | number | boolean | null | undefined>
): Record<string, string> {
  const out: Record<string, string> = {};
  const merged: Record<string, string | number | boolean | null | undefined> = {
    app: "shikkhok",
    ...labels,
  };
  for (const key of Object.keys(merged).sort()) {
    const v = merged[key];
    if (v === null || v === undefined) continue;
    out[key] = String(v).slice(0, 128);
  }
  return out;
}

/** Labels for a self-rated attempt; none at all when the student didn't rate it. */
export function confidenceLabels(correct: boolean, confidence?: "sure" | "unsure"): Record<string, string | boolean> {
  if (!confidence) return {};
  return {
    confidence,
    ...(!correct && confidence === "sure" ? { confident_slip: true } : {}),
    ...(correct && confidence === "unsure" ? { fragile_solve: true } : {}),
  };
}

function toIsoString(d: Date | string | undefined): string {
  const date = d === undefined ? new Date() : new Date(d);
  if (Number.isNaN(date.getTime())) throw new Error("[memory] invalid saidAt");
  return date.toISOString();
}

export function truncateCorrection(text: string): string {
  let t = text.slice(0, MAX_CORRECTION_CHARS);
  if (/[\uD800-\uDBFF]$/.test(t)) t = t.slice(0, -1);
  return t;
}

// ---------------------------------------------------------------------------
// Core 4: space_for (above), recall, remember, forget
// ---------------------------------------------------------------------------

export async function recall(user_id: string, cue: string): Promise<string> {
  const mem = space_for(user_id);
  const safeCue = cue.trim().slice(0, 500) || "student past mistakes and mastered concepts";
  return guard("briefing", READ_TIMEOUT_MS, () =>
    mem.briefing({ cue: safeCue, budgetChars: BRIEFING_BUDGET_CHARS })
  );
}

export interface RememberOpts {
  externalId: string;
  labels: Record<string, string | number | boolean | null | undefined>;
  saidAt?: Date | string;
  title?: string;
}

export async function remember(
  user_id: string,
  user_message: string,
  opts: RememberOpts
): Promise<SourceRecord> {
  const mem = space_for(user_id);
  const content = String(user_message).slice(0, MAX_MESSAGE_CHARS);
  if (!content.trim()) throw new Error("[memory] refusing to remember an empty message");
  const saidAt = toIsoString(opts.saidAt);
  const src = await guard("memories.add", WRITE_TIMEOUT_MS, () =>
    mem.memories.add({
      messages: [{ role: "user", content, time: saidAt }],
      title: opts.title?.slice(0, 200),
      saidAt,
      timezone: IST_TIMEZONE,
      externalId: opts.externalId,
      labels: deterministicLabels(opts.labels),
    })
  );
  return normalizeSource(src);
}

export async function forget(user_id: string): Promise<void> {
  const spaceId = studentSpaceId(user_id);
  if (spaceId === BATCH_SPACE_ID || !spaceId.startsWith(STUDENT_SPACE_PREFIX)) {
    throw new Error("[memory] refusing to forget a non-student space");
  }
  try {
    await guard("forgetSpace", FORGET_TIMEOUT_MS, () => rootClient().forgetSpace(spaceId));
  } catch (err) {
    if (!isNotFound(err)) throw err;
  } finally {
    spaces.delete(spaceId);
  }
}

// ---------------------------------------------------------------------------
// Extended Helpers
// ---------------------------------------------------------------------------

export interface RecallWithBatch {
  student: string;
  batch: string;
  block: string;
  degraded: boolean;
}

export async function recall_with_batch(
  user_id: string,
  cue: string
): Promise<RecallWithBatch> {
  if (!is_geniffy_configured()) {
    return {
      student: "",
      batch: "",
      block: [
        wrapMemoryBlock("Nothing is known about this user yet.", "student"),
        wrapMemoryBlock("No shared batch syllabus uploaded yet.", "batch"),
      ].join("\n"),
      degraded: false,
    };
  }
  const batch = batch_space();
  const safeCue = cue.trim().slice(0, 500) || "student mistakes and Madhyamik maths syllabus";
  const [s, b] = await Promise.allSettled([
    recall(user_id, safeCue),
    guard("briefing(batch)", READ_TIMEOUT_MS, () =>
      batch.briefing({ cue: safeCue, budgetChars: 1600 })
    ),
  ]);
  const student = s.status === "fulfilled" ? s.value : "";
  const batchText = b.status === "fulfilled" ? b.value : "";
  return {
    student,
    batch: batchText,
    block: [
      wrapMemoryBlock(student || "Nothing is known about this user yet.", "student"),
      wrapMemoryBlock(batchText || "No shared batch syllabus notes match this topic yet.", "batch"),
    ].join("\n"),
    degraded: s.status === "rejected" || b.status === "rejected",
  };
}

async function paginate<T>(
  fetchPage: (cursor?: number) => Promise<{ items: unknown[]; next: number | null | undefined }>,
  map: (x: unknown) => T
) {
  const out: T[] = [];
  let cursor: number | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const { items, next } = await fetchPage(cursor);
    out.push(...items.map(map));
    if (next === null || next === undefined || items.length === 0) break;
    cursor = next;
  }
  return out;
}

export async function list_all_memories(user_id: string): Promise<MemoryRecord[]> {
  const mem = space_for(user_id);
  return paginate(async (cursor) => {
    const res = await guard("memories.list", READ_TIMEOUT_MS, () =>
      mem.memories.list({ limit: PAGE_SIZE, cursor })
    );
    return { items: res.memories ?? [], next: res.next };
  }, normalizeMemory);
}

async function listSources(mem: Geniffy): Promise<SourceRecord[]> {
  return paginate(async (cursor) => {
    const res = await guard("sources.list", READ_TIMEOUT_MS, () =>
      mem.sources.list({ limit: PAGE_SIZE, cursor })
    );
    return { items: res.sources ?? [], next: res.next };
  }, normalizeSource);
}

export async function list_all_sources(user_id: string): Promise<SourceRecord[]> {
  return listSources(space_for(user_id));
}

export async function resolve_memories_for_source(
  user_id: string,
  sourceId: string,
  misconception?: string | null
): Promise<number[]> {
  const all = await list_all_memories(user_id);
  const ids = all
    .filter(isActiveMemory)
    .filter(
      (m) =>
        m.sourceId === sourceId ||
        (!!misconception && m.sourceLabels.misconception === misconception)
    )
    .map((m) => m.id)
    .filter((id) => Number.isInteger(id));
  return [...new Set(ids)].sort((a, b) => a - b);
}

export interface CorrectionResult {
  corrected: number[];
  missing: number[];
  failed: { id: number; error: string; retryable: boolean }[];
}

export async function correct_misconception_memories(
  user_id: string,
  ids: number[],
  note: string
): Promise<CorrectionResult> {
  const mem = space_for(user_id);
  const text = truncateCorrection(note);
  const result: CorrectionResult = { corrected: [], missing: [], failed: [] };
  for (const id of [...new Set(ids)]) {
    try {
      await guard(`memories.correct(${id})`, WRITE_TIMEOUT_MS, () =>
        mem.memories.correct(id, text)
      );
      result.corrected.push(id);
    } catch (err) {
      if (isNotFound(err)) result.missing.push(id);
      else {
        result.failed.push({
          id,
          error: err instanceof Error ? err.message : String(err),
          retryable: isRetryable(err),
        });
      }
    }
  }
  return result;
}

export interface InspectedMemory extends MemoryRecord {
  /** the sentence the memory was learned from, when export() provides it */
  quote: string | null;
  /** Geniffy holds a contradicting memory: the student should say which one is true */
  clash: boolean;
}

/**
 * Merge memories.list() with export() (which also holds corrected/retired
 * memories) by id, then split them: active ones feed <memory> briefings,
 * retired ones are the audit trail. Newest first, with active clashes on top.
 */
export function splitMemories(listed: MemoryRecord[], exported: unknown[] = []) {
  const byId = new Map<number, InspectedMemory>();
  for (const m of listed) {
    if (Number.isInteger(m.id)) byId.set(m.id, { ...m, quote: null, clash: isClashMemory(m) });
  }
  for (const raw of exported) {
    const m = normalizeMemory(raw);
    if (!Number.isInteger(m.id)) continue;
    const prev = byId.get(m.id);
    byId.set(m.id, {
      ...m,
      text: m.text || prev?.text || "",
      saidAt: m.saidAt ?? prev?.saidAt ?? null,
      sourceId: m.sourceId ?? prev?.sourceId ?? null,
      sourceLabels: Object.keys(m.sourceLabels).length ? m.sourceLabels : (prev?.sourceLabels ?? {}),
      quote: str((raw as { quote?: unknown } | null)?.quote) ?? prev?.quote ?? null,
      clash: isClashMemory(m),
    });
  }
  const all = [...byId.values()].sort((a, b) => (b.saidAt ?? "").localeCompare(a.saidAt ?? "") || b.id - a.id);
  return {
    all,
    // sort() is stable, so each group stays newest first
    activeMemories: all.filter((m) => isActiveMemory(m)).sort((a, b) => Number(b.clash) - Number(a.clash)),
    retiredMemories: all.filter((m) => !isActiveMemory(m)),
  };
}

/** The two live reads behind every "what do you remember?" answer: mem.context() + mem.briefing(). */
async function readContextAndBriefing(user_id: string, question: string) {
  const mem = space_for(user_id);
  const [contextText, briefing] = await Promise.all([
    guard("context", READ_TIMEOUT_MS, () => mem.context(question, { limit: 15, withSources: true })),
    recall(user_id, question),
  ]);
  return { contextText, briefing };
}

export async function what_do_you_remember(
  user_id: string,
  question = "What mistakes, misconceptions, student reasoning, and mastered topics do you remember?"
) {
  const space = studentSpaceId(user_id);
  if (!is_geniffy_configured()) {
    return {
      configured: false,
      space,
      contextText: "Geniffy API key is not configured yet (running with local session cache).",
      briefing: "",
      memories: [] as MemoryRecord[],
      activeMemories: [] as InspectedMemory[],
      retiredMemories: [] as InspectedMemory[],
      sources: [] as SourceRecord[],
      exportError: null as string | null,
    };
  }
  const [{ contextText, briefing }, memories, sources, exported] = await Promise.all([
    readContextAndBriefing(user_id, question),
    list_all_memories(user_id),
    list_all_sources(user_id),
    // export() also holds corrected/retired memories; an empty or missing space is fine
    export_space(user_id).then(
      (e) => ({ memories: (e?.memories ?? []) as unknown[], error: null as string | null }),
      (err) => ({
        memories: [] as unknown[],
        error: isNotFound(err) ? null : redactSecrets(err instanceof Error ? err.message : String(err)),
      })
    ),
  ]);
  const split = splitMemories(memories, exported.memories);
  return {
    configured: true,
    space,
    contextText,
    briefing,
    memories,
    activeMemories: split.activeMemories,
    retiredMemories: split.retiredMemories,
    sources,
    exportError: exported.error,
  };
}

/**
 * Ask one student's own space a free-form question. Read-only. `latencyMs` is the measured time
 * of the whole lookup. Without an API key nothing is sent: the text says so and adds `localNote`
 * (the caller's summary of the local tracker).
 */
export async function query_student_memory(user_id: string, question: string, localNote = "") {
  const space = studentSpaceId(user_id);
  const q = String(question ?? "")
    .trim()
    .slice(0, MAX_MEMORY_QUESTION_CHARS)
    .replace(/[\uD800-\uDBFF]$/, ""); // never cut a surrogate pair in half
  if (!q) throw new RangeError("question must not be empty");
  const configured = is_geniffy_configured();
  const startedAt = performance.now();
  const { contextText, briefing } = configured
    ? await readContextAndBriefing(user_id, q)
    : {
        contextText: [`Geniffy is not configured on this server, so ${space} was not queried.`, localNote].filter(Boolean).join("\n"),
        briefing: "",
      };
  return {
    configured,
    space,
    question: q,
    contextText,
    briefing,
    latencyMs: Math.round(performance.now() - startedAt),
    queriedAt: new Date().toISOString(),
    geniffyStatus: get_geniffy_status(),
  };
}

/** Correct (retire) one memory in this student's own space. */
export async function correct_single_memory(
  user_id: string,
  memoryId: number,
  correctionText: string
): Promise<{ id: number; corrected: boolean; missing: boolean; failed: CorrectionResult["failed"][number] | null }> {
  if (!Number.isInteger(memoryId) || memoryId <= 0) throw new RangeError("memoryId must be a positive integer");
  const text = String(correctionText ?? "").trim();
  if (!text) throw new RangeError("correctionText must not be empty");
  const res = await correct_misconception_memories(user_id, [memoryId], text);
  return {
    id: memoryId,
    corrected: res.corrected.includes(memoryId),
    missing: res.missing.includes(memoryId),
    failed: res.failed[0] ?? null,
  };
}

export interface MemoryVersion extends InspectedMemory {
  /** still believed by Geniffy; false for struck, superseded and ended versions */
  active: boolean;
}

function toVersion(raw: unknown): MemoryVersion {
  const m = normalizeMemory(raw);
  return { ...m, quote: str((raw as { quote?: unknown } | null)?.quote), clash: isClashMemory(m), active: isActiveMemory(m) };
}

/**
 * One memory and the versions Geniffy links to it: memories.get(id) in this student's own space.
 * Read-only; null when the space has no such memory. `history` is passed on as the API returns it,
 * oldest first: it usually includes the memory itself and, for a clash, the memory it clashes with.
 * The API's own `current` flag only marks the memory that was asked for (struck ones have it too),
 * so whether a version still holds is read from its status.
 */
export async function getMemoryHistory(
  studentId: string,
  memoryId: number
): Promise<{ memory: MemoryVersion; history: MemoryVersion[]; latencyMs: number } | null> {
  if (!Number.isSafeInteger(memoryId) || memoryId <= 0) throw new RangeError("memoryId must be a positive integer");
  // checked here because a cached space client outlives a removed key
  if (!is_geniffy_configured()) throw new MemoryUnavailableError("GENIFFY_API_KEY is not set");
  const mem = space_for(studentId);
  const startedAt = performance.now();
  try {
    const res = await guard("memories.get", READ_TIMEOUT_MS, () => mem.memories.get(memoryId));
    return {
      memory: toVersion(res.memory),
      history: (res.history ?? []).map(toVersion),
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

export async function get_batch_context(topicCue: string) {
  if (!is_geniffy_configured()) {
    return {
      configured: false,
      space: BATCH_SPACE_ID,
      contextText: "Geniffy API key is not configured yet.",
      sources: [] as SourceRecord[],
    };
  }
  const batchMem = batch_space();
  const [contextText, sources] = await Promise.all([
    guard("batch.context", READ_TIMEOUT_MS, () =>
      batchMem.context(topicCue, { limit: 10, withSources: true })
    ),
    listSources(batchMem),
  ]);
  return {
    configured: true,
    space: BATCH_SPACE_ID,
    contextText,
    sources,
  };
}

export async function find_source_by_external_id(
  user_id: string,
  externalId: string
): Promise<SourceRecord | null> {
  const mem = space_for(user_id);
  try {
    return normalizeSource(
      await guard("sources.get(externalId)", READ_TIMEOUT_MS, () =>
        mem.sources.get({ externalId })
      )
    );
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

export async function check_source_status(
  user_id: string,
  sourceId: string
): Promise<SourceRecord> {
  const mem = space_for(user_id);
  return normalizeSource(
    await guard("sources.get", READ_TIMEOUT_MS, () => mem.sources.get(sourceId))
  );
}

export async function wait_source_short(
  user_id: string,
  sourceId: string,
  ms = 5000
): Promise<SourceRecord> {
  const mem = space_for(user_id);
  try {
    const src = await guard("sources.wait", ms + 3000, () =>
      mem.sources.wait(sourceId, { timeoutMs: ms, intervalMs: 1000 })
    );
    return normalizeSource(src);
  } catch (err) {
    if (isNotFound(err) || err instanceof AuthenticationError || err instanceof UsageLimitError) {
      throw err;
    }
    return check_source_status(user_id, sourceId);
  }
}

export async function export_space(user_id: string) {
  const mem = space_for(user_id);
  return guard("export", READ_TIMEOUT_MS * 2, () => mem.export());
}

export interface BatchFileOpts {
  filename: string;
  externalId: string;
  title?: string;
  labels?: Record<string, string>;
}

/** The three batch-space operations add_batch_file needs (injectable for tests). */
export interface BatchFileOps {
  getByExternalId(externalId: string): Promise<SourceRecord | null>;
  listSources(): Promise<SourceRecord[]>;
  addFile(file: Uint8Array | ArrayBuffer | Blob, opts: BatchFileOpts): Promise<SourceRecord>;
}

/**
 * Idempotent upload: a source already holding this externalId (and not failed)
 * is returned with reused: true instead of uploading again.
 */
export async function add_batch_file_via(
  ops: BatchFileOps,
  file: Uint8Array | ArrayBuffer | Blob,
  opts: BatchFileOpts
): Promise<{ source: SourceRecord; reused: boolean }> {
  const existing =
    (await ops.getByExternalId(opts.externalId)) ??
    (await ops.listSources()).find((s) => s.externalId === opts.externalId) ??
    null;
  if (existing && existing.status !== "failed") return { source: existing, reused: true };
  return { source: await ops.addFile(file, opts), reused: false };
}

export async function add_batch_file(
  file: Uint8Array | ArrayBuffer | Blob,
  opts: BatchFileOpts
): Promise<{ source: SourceRecord; reused: boolean }> {
  const mem = batch_space();
  return add_batch_file_via(
    {
      async getByExternalId(externalId) {
        try {
          return normalizeSource(
            await guard("sources.get(batch externalId)", READ_TIMEOUT_MS, () => mem.sources.get({ externalId }))
          );
        } catch (err) {
          if (isNotFound(err)) return null;
          throw err;
        }
      },
      listSources: () => listSources(mem),
      async addFile(f, o) {
        return normalizeSource(
          await guard("memories.addFile", WRITE_TIMEOUT_MS * 5, () =>
            mem.memories.addFile(f, {
              filename: o.filename,
              title: o.title ?? o.filename,
              externalId: o.externalId,
              labels: deterministicLabels({ kind: "batch_material", ...o.labels }),
            })
          )
        );
      },
    },
    file,
    opts
  );
}
