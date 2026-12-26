/**
 * Part 4A tests: memory inspector (active vs retired), per-memory correction route,
 * LLM timeout/failure fallback + Banglish topics, and Forget Me.
 * Run with: bun run tests/inspector.test.ts
 * Offline: Geniffy is disabled; fakes are injected through createApp(store, { memoryOps })
 * and CohortStore({ memory }); globalThis.fetch is mocked for the LLM checks.
 */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;
delete process.env.LLM_TIMEOUT_MS;
process.env.GENIFFY_API_KEY = "";
process.env.SESSION_SECRET ??= "test-secret-0123456789abcdef0123456789abcdef";

const memory = await import("../src/memory.js");
const tutor = await import("../src/tutor.js");
const { CohortStore } = await import("../src/store.js");
const { createApp } = await import("../src/server.js");
delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;
delete process.env.LLM_TIMEOUT_MS;
process.env.GENIFFY_API_KEY = "";
type MemoryPort = import("../src/store.js").MemoryPort;
type MemoryRecord = import("../src/memory.js").MemoryRecord;
type InspectedMemory = import("../src/memory.js").InspectedMemory;
type SourceRecord = import("../src/memory.js").SourceRecord;
type Inspect = typeof memory.what_do_you_remember;

/** Files under `dir` (recursive, forward-slash paths) that pass `keep`; [] if the dir is missing. */
function listFiles(dir: string, keep: (f: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return (readdirSync(dir, { recursive: true }) as string[])
    .map((f) => `${dir}/${String(f).replace(/\\/g, "/")}`)
    .filter(keep);
}

let failed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  const t0 = Date.now();
  try {
    await fn();
    console.log(`  PASS (${Date.now() - t0}ms) - ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL - ${name}\n`, err);
  }
}

const tmpRoot = mkdtempSync(join(tmpdir(), "shikkhok-inspector-"));
let n = 0;
const stateFile = () => join(tmpRoot, `s${n++}`, "cohort_state.json");

const mem = (id: number, status: string, text: string, saidAt: string | null = null): MemoryRecord => ({
  id,
  text,
  kind: "detail",
  status,
  saidAt,
  sourceId: `src_${id}`,
  sourceLabels: { kind: "attempt" },
});

/** what_do_you_remember stand-in with per-student spaces. */
function fakeInspect(spaces: Map<string, { memories: MemoryRecord[]; exported: unknown[]; sources: SourceRecord[] }>, calls: string[] = []): Inspect {
  return (async (userId: string) => {
    calls.push(userId);
    const sp = spaces.get(userId) ?? { memories: [], exported: [], sources: [] };
    const split = memory.splitMemories(sp.memories, sp.exported);
    return {
      configured: true,
      space: memory.studentSpaceId(userId),
      contextText: sp.memories.length ? `${sp.memories.length} memories about ${userId}` : "Nothing is known about this user yet.",
      briefing: "",
      memories: sp.memories,
      activeMemories: split.activeMemories,
      retiredMemories: split.retiredMemories,
      sources: sp.sources,
      exportError: null,
    };
  }) as Inspect;
}

/** Store MemoryPort that looks configured and records forget() calls. */
class FakePort implements MemoryPort {
  forgotten: string[] = [];
  is_geniffy_configured = () => true;
  isRetryable = () => false;
  buildAttemptMessage = memory.buildAttemptMessage;
  async remember(_u: string, _m: string, opts: import("../src/memory.js").RememberOpts) {
    return { id: `src_${opts.externalId}`, status: "learned", title: null, externalId: opts.externalId, labels: {}, saidAt: null };
  }
  async find_source_by_external_id() {
    return null;
  }
  async wait_source_short(_u: string, id: string) {
    return { id, status: "learned", title: null, externalId: null, labels: {}, saidAt: null };
  }
  async resolve_memories_for_source() {
    return [];
  }
  async correct_misconception_memories() {
    return { corrected: [], missing: [], failed: [] };
  }
  async forget(u: string) {
    this.forgotten.push(u);
  }
  async recall() {
    return "";
  }
  async list_all_memories() {
    return [];
  }
  async list_all_sources() {
    return [];
  }
}

async function login(base: string, userId: string) {
  const r = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ userId }),
  });
  assert.equal(r.status, 200);
  return (r.headers.get("set-cookie") ?? "").split(";")[0]!;
}

console.log("Shikkhok Part 4A tests");

// ---------------------------------------------------------------------------
await test("1. inspector splits active vs retired memories; sources use saidAt", async () => {
  // pure split: list() has current memories, export() also has corrected/retired ones + quotes
  const listed = [mem(1, "current", "Adds denominators", "2026-12-08T04:30:00Z"), mem(2, "current", "Keeps the minus", "2026-12-09T04:30:00Z")];
  const exported = [
    { id: 1, text: "Adds denominators", kind: "detail", status: "current", said_at: "2026-12-08T04:30:00Z", quote: "I added 2+3=5" },
    { id: 2, text: "Keeps the minus", kind: "detail", status: "corrected", said_at: "2026-12-09T04:30:00Z", quote: "kept -4" },
    { id: 3, text: "Only positive root", kind: "detail", status: "superseded", said_at: "2026-12-05T04:30:00Z", quote: null },
    { id: 4, text: "Clashing fact", kind: "detail", status: "clash", said_at: null },
    { id: 5, text: "Repeated fact", kind: "detail", status: "corroborated", said_at: null },
    { id: 6, text: "Struck fact", kind: "detail", status: "struck", said_at: null },
    { id: 7, text: "Same clash, export() name", kind: "detail", status: "conflicted", said_at: null },
  ];
  const split = memory.splitMemories(listed, exported);
  assert.deepEqual(split.activeMemories.map((m) => m.id).sort(), [1, 4, 5, 7], "corroborated and conflicted memories stay active");
  assert.deepEqual(split.retiredMemories.map((m) => m.id).sort(), [2, 3, 6]);
  assert.equal(split.activeMemories.find((m) => m.id === 1)!.quote, "I added 2+3=5", "quote preserved");
  assert.equal(split.retiredMemories.find((m) => m.id === 2)!.quote, "kept -4");
  assert.equal(split.retiredMemories.find((m) => m.id === 2)!.status, "corrected", "export() status wins");
  assert.ok(split.all.every((m) => "saidAt" in m && !("said_at" in m)));

  // SourceRecord shape: saidAt / externalId, never added_at
  const src = memory.normalizeSource({ id: "s1", status: "learned", title: "Attempt", external_id: "attempt:x", said_at: "2026-12-10T04:30:00Z", added_at: "zzz" });
  assert.equal(src.saidAt, "2026-12-10T04:30:00Z");
  assert.equal(src.externalId, "attempt:x");
  assert.ok(!("added_at" in src));
  // The UI is now a React app (web/src) bundled into public/assets — neither may ever read added_at.
  const uiFiles = [
    ...listFiles("web/src", (f) => /\.(ts|tsx)$/.test(f)),
    ...listFiles("public/assets", (f) => f.endsWith(".js")),
  ];
  assert.ok(uiFiles.some((f) => f.startsWith("web/src")), "web/src UI sources found");
  assert.ok(uiFiles.some((f) => f.startsWith("public/assets")), "built UI bundle found in public/assets (run `bun run build:web`)");
  for (const f of uiFiles) assert.doesNotMatch(readFileSync(f, "utf8"), /added_at/, `UI renders saidAt, not added_at (${f})`);

  // unconfigured what_do_you_remember keeps the backward-compatible shape
  const off = await memory.what_do_you_remember("arjun");
  assert.equal(off.configured, false);
  assert.deepEqual([off.memories, off.activeMemories, off.retiredMemories, off.sources], [[], [], [], []]);

  // full inspection: Geniffy split + local tracker split + status
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  await tutor.resetDemoCohort(store); // rohan: bracket mastered, fractions + quadratics active
  const spaces = new Map([["rohan", { memories: listed, exported, sources: [src] }]]);
  const insp = await tutor.getStudentMemoryInspection("rohan", store, { inspect: fakeInspect(spaces) });
  assert.deepEqual(insp.activeMemories.map((m: InspectedMemory) => m.id).sort(), [1, 4, 5, 7]);
  assert.deepEqual(insp.retiredMemories.map((m: InspectedMemory) => m.id).sort(), [2, 3, 6]);
  assert.deepEqual(insp.localMisconceptions.mastered.map((m) => m.misconceptionId), ["bracket_expansion_power"]);
  assert.deepEqual(
    insp.localMisconceptions.active.map((m) => m.misconceptionId).sort(),
    ["adding_denominators", "quadratic_missing_root"]
  );
  assert.equal(insp.geniffy.sources[0]!.saidAt, "2026-12-10T04:30:00Z");
  assert.equal(insp.llmMode, "adaptive-local");
  assert.ok("lastOkAt" in insp.geniffyStatus && "lastError" in insp.geniffyStatus);
  assert.equal(insp.lastRequestId, insp.geniffyStatus.lastRequestId);
  assert.ok(Array.isArray(insp.geniffy.memories), "legacy memories array kept");

  // status never leaks secrets
  process.env.GEMINI_API_KEY = "gm-secret-value-123456";
  assert.doesNotMatch(JSON.stringify(memory.get_geniffy_status()), /gm-secret-value/);
  delete process.env.GEMINI_API_KEY;
  await store.stop();
});

// ---------------------------------------------------------------------------
await test("2. POST /api/memory/correct: 400 on bad input, 403 for teacher, scoped to req.auth.uid", async () => {
  const spaces = new Map([
    ["arjun", { memories: [mem(7, "current", "Arjun adds denominators")], exported: [] as unknown[], sources: [] as SourceRecord[] }],
    ["priya", { memories: [mem(99, "current", "Priya keeps the minus")], exported: [] as unknown[], sources: [] as SourceRecord[] }],
  ]);
  const correctCalls: Array<[string, number, string]> = [];
  const inspectCalls: string[] = [];
  const correctSingle = (async (userId: string, memoryId: number, text: string) => {
    correctCalls.push([userId, memoryId, text]);
    const sp = spaces.get(userId)!;
    const m = sp.memories.find((x) => x.id === memoryId); // Geniffy correct() is per bound space
    if (!m) return { id: memoryId, corrected: false, missing: true, failed: null };
    m.status = "corrected";
    return { id: memoryId, corrected: true, missing: false, failed: null };
  }) as typeof memory.correct_single_memory;

  const store = new CohortStore({ file: stateFile() });
  await store.load();
  const server = createApp(store, { memoryOps: { correctSingle, inspect: fakeInspect(spaces, inspectCalls) } }).listen(0);
  const plain = createApp(store).listen(0); // real memory ops, Geniffy unconfigured
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const plainBase = `http://127.0.0.1:${(plain.address() as AddressInfo).port}`;
  try {
    const arjun = await login(base, "arjun");
    const teacher = await login(base, "teacher");
    const post = (cookie: string, body: unknown, b = base) =>
      fetch(`${b}/api/memory/correct`, {
        method: "POST",
        headers: { ...(cookie ? { cookie } : {}), "content-type": "application/json" },
        body: JSON.stringify(body),
      });

    const bad: unknown[] = [
      {},
      { correctionText: "x" },
      { memoryId: "7", correctionText: "x" },
      { memoryId: 0, correctionText: "x" },
      { memoryId: -3, correctionText: "x" },
      { memoryId: 1.5, correctionText: "x" },
      { memoryId: 7 },
      { memoryId: 7, correctionText: "   " },
      { memoryId: 7, correctionText: "x".repeat(2001) },
    ];
    for (const body of bad) assert.equal((await post(arjun, body)).status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(correctCalls.length, 0, "nothing reaches Geniffy on bad input");

    assert.equal((await post(teacher, { memoryId: 7, correctionText: "x" })).status, 403);
    assert.equal((await post("", { memoryId: 7, correctionText: "x" })).status, 401);
    assert.equal(correctCalls.length, 0);

    // body tries to aim at priya: ignored, the cookie decides
    const ok = await post(arjun, { memoryId: 7, correctionText: "I now find the LCM first", studentId: "priya", userId: "priya" });
    assert.equal(ok.status, 200);
    const okBody = (await ok.json()) as any;
    assert.deepEqual(correctCalls.at(-1), ["arjun", 7, "I now find the LCM first"]);
    assert.equal(okBody.result.corrected, true);
    assert.equal(okBody.inspection.student.id, "arjun");
    assert.deepEqual(okBody.inspection.retiredMemories.map((m: any) => m.id), [7]);
    assert.deepEqual(okBody.inspection.activeMemories, []);
    assert.ok(inspectCalls.every((u) => u === "arjun"), "only arjun's space inspected");

    // priya's memory id from arjun's session: not in arjun's space -> 404, priya untouched
    const cross = await post(arjun, { memoryId: 99, correctionText: "hijack" });
    assert.equal(cross.status, 404);
    assert.deepEqual(correctCalls.at(-1), ["arjun", 99, "hijack"]);
    assert.equal(spaces.get("priya")!.memories[0]!.status, "current");

    // without Geniffy the real route answers 503, not 500
    const plainArjun = await login(plainBase, "arjun");
    const unavailable = await post(plainArjun, { memoryId: 7, correctionText: "x" }, plainBase);
    assert.equal(unavailable.status, 503);
  } finally {
    server.close();
    plain.close();
    await store.stop();
  }
});

// ---------------------------------------------------------------------------
await test("3. LLM timeout / non-200 / rejection fall back to the bilingual engine; Banglish topics", async () => {
  const realFetch = globalThis.fetch;
  const realWarn = console.warn;
  const warnings: string[] = [];
  console.warn = (...args: unknown[]) => void warnings.push(args.map(String).join(" "));
  process.env.GEMINI_API_KEY = "gm-test-SECRET-123";
  process.env.OPENAI_API_KEY = "sk-test-SECRET-456";
  process.env.LLM_TIMEOUT_MS = "50";
  const seen: Array<{ url: string; hasSignal: boolean }> = [];
  const mockFetch = (impl: (init?: RequestInit) => Promise<Response>) => {
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      seen.push({ url: String(url), hasSignal: init?.signal instanceof AbortSignal });
      return impl(init);
    }) as typeof fetch;
  };
  try {
    assert.equal(tutor.getLlmMode(), "gemini");

    const scenarios: Array<[string, (init?: RequestInit) => Promise<Response>]> = [
      ["network error", async () => Promise.reject(new TypeError("fetch failed"))],
      ["HTTP 500", async () => new Response("boom", { status: 500 })],
      ["HTTP 401", async () => new Response('{"error":"bad key"}', { status: 401 })],
      ["empty 200", async () => new Response("{}", { status: 200, headers: { "content-type": "application/json" } })],
      [
        "hang until timeout",
        (init) =>
          new Promise<Response>((_, reject) => {
            init?.signal?.addEventListener("abort", () => reject(init.signal!.reason));
          }),
      ],
    ];
    for (const [name, impl] of scenarios) {
      mockFetch(impl);
      seen.length = 0;
      const t0 = Date.now();
      const reply = await tutor.generateOptionalLlmReply("system", "user");
      assert.equal(reply, null, `${name} -> null`);
      assert.ok(Date.now() - t0 < 2000, `${name} bounded by timeout`);
      assert.equal(seen.length, 2, `${name}: tried Gemini then OpenAI`);
      assert.ok(seen.every((s) => s.hasSignal), `${name}: AbortSignal attached`);
    }
    assert.ok(warnings.some((w) => /timeout after 50ms/.test(w)));
    assert.ok(warnings.some((w) => /HTTP 500/.test(w)));
    for (const w of warnings) assert.doesNotMatch(w, /SECRET/, "no key in logs");

    // a working LLM is still used
    mockFetch(async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: "LLM says hi" }] } }] })
    );
    assert.equal(await tutor.generateOptionalLlmReply("s", "u"), "LLM says hi");

    // and never repeats an internal question id
    mockFetch(async () => Response.json({ candidates: [{ content: { parts: [{ text: "Last time, on question quad_2, you kept one root." }] } }] }));
    assert.equal(await tutor.generateOptionalLlmReply("s", "u"), "Last time, on a Quadratic Equations question, you kept one root.");

    // tutor turns never throw when the LLM is down
    mockFetch(async () => Promise.reject(new TypeError("fetch failed")));
    const store = new CohortStore({ file: stateFile() });
    await store.load();
    const open = await tutor.openTutorSession({ studentId: "arjun", sessionDate: "2026-12-14" }, store);
    assert.match(open.tutorGreeting, /Arjun/);

    const banglish = await tutor.askTutor({ studentId: "arjun", question: "vognangso te hor kibhabe jog korbo?" });
    assert.equal(banglish.source, "local");
    assert.equal(banglish.usedMemory, false);
    assert.match(banglish.answer, /LCM/);
    assert.match((await tutor.askTutor({ studentId: "arjun", question: "(a+b) er borgo er sutro ki?" })).answer, /2ab/);
    assert.match((await tutor.askTutor({ studentId: "arjun", question: "bondhoni khulle chinho ki hoy?" })).answer, /-1|minus/i);
    assert.match((await tutor.askTutor({ studentId: "arjun", question: "dighat somikoron er mool kota?" })).answer, /negative|±|\(-a\)/i);
    assert.match((await tutor.askTutor({ studentId: "arjun", question: "trikonomiti te sin 30 koto?" })).answer, /sin 30° = 1\/2/);
    const personal = await tutor.askTutor({ studentId: "arjun", question: "amar ager bhul ki chilo?" });
    assert.match(personal.answer, /don't know/);
    assert.equal(personal.usedMemory, false);
    assert.equal(tutor.topicFor("What is a short cut?"), undefined, "'hor' must not match inside 'short'");
    // the same Banglish routing with an explicit (exam, subject) scope, and the scope-first search
    const scopedAsk = await tutor.askTutor({ studentId: "arjun", examId: "madhyamik", subjectId: "mathematics", question: "vognangso te hor kibhabe jog korbo?" });
    assert.match(scopedAsk.answer, /LCM/);
    assert.equal(tutor.topicFor("What is a short cut?", { examId: "madhyamik", subjectId: "mathematics" }), undefined);
    assert.equal(tutor.topicFor("trikonomiti te sin 30 koto?", { examId: "madhyamik", subjectId: "mathematics" })?.id, "trig_ratio_swap");
    await store.stop();
  } finally {
    globalThis.fetch = realFetch;
    console.warn = realWarn;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.LLM_TIMEOUT_MS;
  }
  assert.equal(tutor.getLlmMode(), "adaptive-local");
});

// ---------------------------------------------------------------------------
await test("4. DELETE /api/memory/me forgets only that student (local + Geniffy), never the batch space", async () => {
  const port = new FakePort();
  const file = stateFile();
  const store = new CohortStore({ file, memory: port, reconcileIntervalMs: 60_000 });
  await store.load();
  await tutor.resetDemoCohort(store);
  await store.flush();
  const before = JSON.parse(readFileSync(file, "utf8"));
  assert.ok(before.students.priya.attempts.length > 0);

  const server = createApp(store, { memoryOps: { inspect: fakeInspect(new Map()) } }).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const teacher = await login(base, "teacher");
    assert.equal((await fetch(`${base}/api/memory/me`, { method: "DELETE", headers: { cookie: teacher } })).status, 403);
    assert.equal((await fetch(`${base}/api/memory/me`, { method: "DELETE" })).status, 401);
    assert.deepEqual(port.forgotten, []);

    const priya = await login(base, "priya");
    const del = await fetch(`${base}/api/memory/me?studentId=rohan`, {
      method: "DELETE",
      headers: { cookie: priya, "content-type": "application/json" },
      body: JSON.stringify({ studentId: "rohan" }),
    });
    assert.equal(del.status, 200);
    const body = (await del.json()) as any;
    assert.deepEqual([body.forgotten, body.studentId, body.space], [true, "priya", "student_priya"]);
    assert.deepEqual(port.forgotten, ["priya"], "only priya's space forgotten");

    // local: priya gone, everyone else byte-for-byte the same
    await store.flush();
    const after = JSON.parse(readFileSync(file, "utf8"));
    assert.equal(after.students.priya, undefined);
    for (const id of Object.keys(before.students).filter((x) => x !== "priya")) {
      assert.deepEqual(after.students[id], before.students[id], `${id} untouched`);
    }

    // clean slate from priya's side, no auto-rebuild from the forgotten space
    const state = (await (await fetch(`${base}/api/memory/state`, { headers: { cookie: priya } })).json()) as any;
    assert.deepEqual([state.attempts, state.misconceptions], [[], {}]);
    const insp = (await (await fetch(`${base}/api/memory/inspect`, { headers: { cookie: priya } })).json()) as any;
    assert.deepEqual([insp.activeMemories, insp.retiredMemories, insp.localMisconceptions.active], [[], [], []]);
    const open = (await (
      await fetch(`${base}/api/tutor/open`, {
        method: "POST",
        headers: { cookie: priya, "content-type": "application/json" },
        body: JSON.stringify({ sessionDate: "2026-12-14" }),
      })
    ).json()) as any;
    assert.equal(open.evidenceCard, null);
    assert.equal(open.targetedMisconceptionId, null);
  } finally {
    server.close();
    await store.stop();
  }

  // Geniffy not configured: local history is still erased, and the response says no remote space was touched
  const offline = new CohortStore({ file: stateFile() });
  await offline.load();
  await tutor.resetDemoCohort(offline);
  const res = await tutor.forgetStudentCompletely("ananya", offline);
  assert.deepEqual([res.forgotten, res.geniffyForgotten], [true, false]);
  assert.equal(offline.getStudent("ananya"), null);
  assert.ok(offline.getStudent("rohan"), "others kept");
  await offline.stop();

  // the batch space can never be addressed through forget()
  assert.throws(() => memory.studentSpaceId(memory.BATCH_SPACE_ID), /invalid user id/);
  assert.throws(() => memory.studentSpaceId("batch_anything"), /invalid user id/);
  assert.throws(() => memory.studentSpaceId("../batch_madhyamik_2026"));
  await assert.rejects(memory.forget(memory.BATCH_SPACE_ID), /invalid user id/);
  assert.ok(!(port.forgotten as string[]).includes(memory.BATCH_SPACE_ID));
});

await test("5. LLM replies are plain text: LaTeX / Markdown become Unicode maths; truncated replies end on a sentence", () => {
  const raw = String.raw`### Step 1
**Rule:** add $\frac{1}{2}$ and $\frac{1}{3}$.
$$\text{LCM} = 2 \times 3 = 6$$
* So $\sin 30^\circ + \cos 60^\circ = 1$, $x^2$, $x^{10}$, $\sqrt{b^2-4ac}$, a_{1}.`;
  const out = tutor.cleanLlmText(raw);
  assert.doesNotMatch(out, /[$#\\]|\*\*/);
  for (const s of ["1/2", "1/3", "LCM = 2 × 3 = 6", "• So", "sin 30° + cos 60° = 1", "x²", "x¹⁰", "√(b²-4ac)", "a₁"]) assert.ok(out.includes(s), `missing "${s}" in ${out}`);
  assert.equal(tutor.cleanLlmText("লব যোগ করো। তারপর $\\frac{3}{6}$"), "লব যোগ করো। তারপর 3/6");
  assert.equal(tutor.cleanLlmText("First find the LCM. Then convert 1/2 to 3/6. Now $\\frac{1 \\times", true), "First find the LCM. Then convert 1/2 to 3/6.");
  // brand name is always অঙ্ক AI, whatever romanised spelling the model emits
  assert.equal(tutor.cleanLlmText("Hello! I am Anko AI, and AnkoAI helps you"), "Hello! I am অঙ্ক AI, and অঙ্ক AI helps you");
  assert.equal(tutor.cleanLlmText("ANKO-AI says hi"), "অঙ্ক AI says hi");
});

// ---------------------------------------------------------------------------
await test("6. POST /api/memory/query: 401 / 403 / 400, only the cookie's space, real telemetry, offline answer", async () => {
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  await tutor.resetDemoCohort(store);
  const stateBefore = JSON.stringify(store.getStudent("rohan"));
  const server = createApp(store).listen(0); // real memory ops: the SDK runs, only the network is faked
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const realFetch = globalThis.fetch;
  const realError = console.error;
  const sent: Array<{ path: string; space: string | null; body: any }> = [];
  let geniffyDown = false;
  try {
    const rohan = await login(base, "rohan");
    const teacher = await login(base, "teacher");
    const post = (cookie: string, body: unknown) =>
      fetch(`${base}/api/memory/query`, {
        method: "POST",
        headers: { ...(cookie ? { cookie } : {}), "content-type": "application/json" },
        body: JSON.stringify(body),
      });

    // offline: a clear local answer, no remote call, no invented latency
    const callsOffline = memory.get_geniffy_status().calls;
    const offRes = await post(rohan, { question: "What mistakes have I repeated?" });
    assert.equal(offRes.status, 200);
    const off = (await offRes.json()) as any;
    assert.deepEqual([off.configured, off.space, off.briefing], [false, "student_rohan", ""]);
    assert.match(off.contextText, /not configured[\s\S]*student_rohan[\s\S]*2 active mistakes, 1 mastered/);
    assert.equal(off.geniffyStatus.calls, callsOffline);

    process.env.GENIFFY_API_KEY = "gnf-test-SECRET-789";
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.hostname === "127.0.0.1") return realFetch(input, init);
      sent.push({ path: url.pathname, space: new Headers(init?.headers).get("x-geniffy-space"), body: JSON.parse(String(init?.body)) });
      await new Promise((r) => setTimeout(r, 20));
      if (geniffyDown) {
        return Response.json(
          { error: { code: "bad_request", message: "refused for key gnf-test-SECRET-789" } },
          { status: 400, headers: { "x-request-id": "req_test_1" } }
        );
      }
      return Response.json(url.pathname === "/v1/context" ? { context: "Keeps only the positive root" } : { briefing: "- x² = 16 so x = 4" });
    }) as typeof fetch;

    // rejected requests never reach Geniffy
    assert.equal((await post("", { question: "hi" })).status, 401);
    assert.equal((await post(teacher, { question: "hi", studentId: "rohan" })).status, 403);
    for (const body of [{}, { question: "" }, { question: "  \n\t " }, { question: 42 }]) {
      const r = await post(rohan, body);
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.deepEqual(await r.json(), { error: "question_required" });
    }
    assert.equal(sent.length, 0);

    // the body aims at priya: ignored, the cookie decides
    const callsBefore = memory.get_geniffy_status().calls;
    const res = await post(rohan, { question: "  Which root do I forget?  ", studentId: "priya", userId: "priya" });
    assert.equal(res.status, 200);
    const out = (await res.json()) as any;
    assert.deepEqual(sent.map((s) => s.path).sort(), ["/v1/briefing", "/v1/context"]);
    assert.ok(sent.every((s) => s.space === "student_rohan"), "only rohan's space is read");
    assert.deepEqual(
      [out.configured, out.space, out.question, out.contextText, out.briefing],
      [true, "student_rohan", "Which root do I forget?", "Keeps only the positive root", "- x² = 16 so x = 4"]
    );
    assert.ok(Number.isInteger(out.latencyMs) && out.latencyMs >= 15, `measured, not invented: ${out.latencyMs}`);
    assert.ok(!Number.isNaN(Date.parse(out.queriedAt)));
    const status = out.geniffyStatus;
    assert.equal(status.calls, callsBefore + 2);
    assert.ok(["context", "briefing"].includes(status.lastOp));
    assert.ok(status.lastLatencyMs >= 15 && status.lastLatencyMs <= out.latencyMs + 1);

    // long questions are capped at 400 characters
    sent.length = 0;
    const long = (await (await post(rohan, { question: "x".repeat(1000) })).json()) as any;
    assert.equal(long.question.length, 400);
    assert.equal(sent.find((s) => s.path === "/v1/context")!.body.question.length, 400);

    // a failed call records its real request id and latency, with the key redacted
    geniffyDown = true;
    console.error = () => {};
    const down = await post(rohan, { question: "again?" });
    assert.ok(down.status >= 500);
    assert.doesNotMatch(await down.text(), /SECRET/, "no key in the error sent to the browser");
    const after = memory.get_geniffy_status();
    assert.equal(after.lastRequestId, "req_test_1");
    assert.ok(after.lastLatencyMs! >= 15);
    assert.doesNotMatch(JSON.stringify(after), /SECRET/);

    assert.equal(JSON.stringify(store.getStudent("rohan")), stateBefore, "asking never changes the local tracker");
  } finally {
    globalThis.fetch = realFetch;
    console.error = realError;
    process.env.GENIFFY_API_KEY = "";
    server.close();
    await store.stop();
  }
});

// ---------------------------------------------------------------------------
await test("7. clashes: both status names recognised, floated to the top of activeMemories, counted", async () => {
  for (const status of ["clash", "conflicted"]) assert.equal(memory.isClashMemory({ status }), true, status);
  for (const status of ["", "current", "corroborated", "struck", "superseded", "ended"]) assert.equal(memory.isClashMemory({ status }), false, status);

  // the clashes are the oldest entries, so only the clash sort can put them first
  const listed = [
    mem(1, "current", "Newest", "2026-12-20T04:30:00Z"),
    mem(2, "clash", "Older clash", "2026-12-08T04:30:00Z"),
    mem(3, "current", "Middle", "2026-12-15T04:30:00Z"),
  ];
  const exported = [
    { id: 2, text: "Older clash", status: "conflicted", said_at: "2026-12-08T04:30:00Z", quote: "checked on 9 Dec" },
    { id: 4, text: "Newer clash", status: "conflicted", said_at: "2026-12-10T04:30:00Z" },
    { id: 5, text: "Retired", status: "struck", said_at: "2026-12-21T04:30:00Z" },
  ];
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  const spaces = new Map([["rohan", { memories: listed, exported: exported as unknown[], sources: [] as SourceRecord[] }]]);
  const insp = await tutor.getStudentMemoryInspection("rohan", store, { inspect: fakeInspect(spaces) });
  assert.deepEqual(insp.activeMemories.map((m) => [m.id, m.clash]), [[4, true], [2, true], [1, false], [3, false]], "clashes first, each group newest first");
  assert.equal(insp.clashCount, 2);
  assert.deepEqual(insp.retiredMemories.map((m) => [m.id, m.clash]), [[5, false]]);
  assert.equal((await tutor.getStudentMemoryInspection("arjun", store, { inspect: fakeInspect(spaces) })).clashCount, 0);
  await store.stop();
});

// ---------------------------------------------------------------------------
await test("8. GET /api/memory/:id/history: 401 / 403 / 400 / 404 / 503, only the cookie's space, real version statuses", async () => {
  const REAL_STATE = "data/cohort_state.json";
  const realState = existsSync(REAL_STATE) ? readFileSync(REAL_STATE, "utf8") : null;
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  await tutor.resetDemoCohort(store);
  const stateBefore = JSON.stringify(store.getStudent("ananya"));
  const server = createApp(store).listen(0); // real memory ops: the SDK runs, only the network is faked
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const realFetch = globalThis.fetch;
  const sent: Array<{ method: string; path: string; space: string | null }> = [];
  const get = (cookie: string, id: string) => fetch(`${base}/api/memory/${id}/history?studentId=priya`, { headers: cookie ? { cookie } : {} });
  try {
    const ananya = await login(base, "ananya");
    const teacher = await login(base, "teacher");

    // without a key: 503, and no remote call is counted
    const callsOffline = memory.get_geniffy_status().calls;
    assert.equal((await get(ananya, "12")).status, 503);
    assert.equal(memory.get_geniffy_status().calls, callsOffline);

    process.env.GENIFFY_API_KEY = "gnf-test-SECRET-history"; // ananya + a new key: no client cached by test 6, so the fetch below is used
    // the shape the live API returns: the memory is part of its own history, and `current` marks the one asked for
    const version = (id: number, status: string, current: boolean) => ({
      id, text: `version ${id}`, kind: "detail", status, said_at: `2026-12-${id}T04:30:00Z`, source: { id: `src_${id}`, kind: "note", title: "t", labels: {} }, current,
    });
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.hostname === "127.0.0.1") return realFetch(input, init);
      sent.push({ method: init?.method ?? "GET", path: url.pathname, space: new Headers(init?.headers).get("x-geniffy-space") });
      await new Promise((r) => setTimeout(r, 20));
      if (url.pathname !== "/v1/memories/12") return Response.json({ error: { code: "not_found", message: "No such memory" } }, { status: 404 });
      return Response.json({ memory: { ...version(12, "clash", true), quote: "my own words" }, history: [version(10, "struck", false), version(12, "clash", true), version(14, "corroborated", false)] });
    }) as typeof fetch;

    // rejected requests never reach Geniffy
    assert.equal((await get("", "12")).status, 401);
    assert.equal((await get(teacher, "12")).status, 403);
    for (const id of ["abc", "-1", "0", "1.5", "1e3", "99999999999999999999"]) {
      const r = await get(ananya, id);
      assert.equal(r.status, 400, id);
      assert.deepEqual(await r.json(), { error: "memoryId_must_be_positive_integer" });
    }
    assert.equal(sent.length, 0);

    const callsBefore = memory.get_geniffy_status().calls;
    const res = await get(ananya, "12");
    assert.equal(res.status, 200);
    const out = (await res.json()) as any;
    assert.deepEqual(sent, [{ method: "GET", path: "/v1/memories/12", space: "student_ananya" }], "one read, in ananya's own space, whatever the query says");
    assert.deepEqual(Object.keys(out).sort(), ["geniffyStatus", "history", "latencyMs", "memory"]);
    assert.deepEqual(
      [out.memory.id, out.memory.status, out.memory.clash, out.memory.quote, out.memory.saidAt, out.memory.sourceId],
      [12, "clash", true, "my own words", "2026-12-12T04:30:00Z", "src_12"]
    );
    // whether a version still holds comes from its status, never from the API's `current` flag
    assert.deepEqual(out.history.map((v: any) => [v.id, v.status, v.active, v.clash]), [[10, "struck", false, false], [12, "clash", true, true], [14, "corroborated", true, false]]);
    assert.ok(Number.isInteger(out.latencyMs) && out.latencyMs >= 15, `measured, not invented: ${out.latencyMs}`);
    assert.deepEqual([out.geniffyStatus.calls, out.geniffyStatus.lastOp], [callsBefore + 1, "memories.get"]);
    assert.doesNotMatch(JSON.stringify(out), /SECRET/);

    // an id this space doesn't have
    const missing = await get(ananya, "77");
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: "memory_not_found" });

    // a call still running when the key is removed must not log it either
    process.env.GENIFFY_API_KEY = "";
    assert.equal(memory.redactSecrets("refused for key gnf-test-SECRET-history"), "refused for key [redacted]");
    process.env.GENIFFY_API_KEY = "gnf-test-SECRET-history";

    await assert.rejects(memory.getMemoryHistory(memory.BATCH_SPACE_ID, 12), /invalid user id/, "the batch space can't be read this way");
    assert.equal(JSON.stringify(store.getStudent("ananya")), stateBefore, "reading history never changes the local tracker");
    assert.equal(existsSync(REAL_STATE) ? readFileSync(REAL_STATE, "utf8") : null, realState, "the repo's own cohort_state.json is not used");
  } finally {
    globalThis.fetch = realFetch;
    process.env.GENIFFY_API_KEY = "";
    server.close();
    await store.stop();
  }
});

// ---------------------------------------------------------------------------
await test("9. inspect + correct with ?date=: retention of mastered traps is computed for that day, bad dates fall back to today", async () => {
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  await tutor.resetDemoCohort(store);
  const correctSingle = (async (_u: string, id: number) => ({ id, corrected: true, missing: false, failed: null })) as typeof memory.correct_single_memory;
  const server = createApp(store, { memoryOps: { correctSingle, inspect: fakeInspect(new Map()) } }).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const cookie = await login(base, "rohan");
    const masteredOn = tutor.istDate(store.getStudent("rohan")!.misconceptions.bracket_expansion_power!.masteredAt!);
    const plus = (n: number) => new Date(Date.parse(`${masteredOn}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
    const inspect = async (date?: string) => (await (await fetch(`${base}/api/memory/inspect${date === undefined ? "" : `?date=${date}`}`, { headers: { cookie } })).json()) as any;

    const soon = (await inspect(masteredOn)).localMisconceptions;
    assert.deepEqual(soon.mastered.map((m: any) => m.retention), [{ score: 1, percent: 100, tier: "strong", stabilityDays: 21, daysElapsed: 0, fragile: false }]);
    assert.ok(soon.active.every((m: any) => !("retention" in m)));
    const later = (await inspect(plus(14))).localMisconceptions.mastered[0].retention;
    assert.deepEqual([later.percent, later.tier, later.daysElapsed], [51, "fading", 14]);

    const today = (await inspect()).localMisconceptions.mastered;
    assert.deepEqual((await inspect("soon")).localMisconceptions.mastered, today);
    assert.ok("retention" in today[0]);

    // the inspection that comes back with a correction is for the same day, so the meters don't jump
    const r = await fetch(`${base}/api/memory/correct?date=${plus(14)}`, {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ memoryId: 7, correctionText: "x" }),
    });
    assert.equal(((await r.json()) as any).inspection.localMisconceptions.mastered[0].retention.percent, 51);
  } finally {
    server.close();
    await store.stop();
  }
});

rmSync(tmpRoot, { recursive: true, force: true });
console.log(failed ? `\n${failed} test(s) failed` : "\nAll Part 4A tests passed");
process.exit(failed ? 1 : 0);
