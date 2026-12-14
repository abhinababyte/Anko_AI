/**
 * Part 3 tests: teacher batch radar, reopen override, RBAC, batch-file idempotency, seed.
 * Run with: bun run tests/teacher.test.ts
 * Offline and deterministic: Geniffy and LLM keys are disabled; a fake MemoryPort
 * stands in where a configured Geniffy is needed.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;
process.env.GENIFFY_API_KEY = "";
process.env.SESSION_SECRET ??= "test-secret-0123456789abcdef0123456789abcdef";

const auth = await import("../src/auth.js");
const data = await import("../src/data.js");
const memory = await import("../src/memory.js");
const tutor = await import("../src/tutor.js");
const { CohortStore } = await import("../src/store.js");
const { createApp } = await import("../src/server.js");
const { runSeed } = await import("../src/seed.js");
delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;
process.env.GENIFFY_API_KEY = "";
type MemoryPort = import("../src/store.js").MemoryPort;
type SourceRecord = import("../src/memory.js").SourceRecord;
type RememberOpts = import("../src/memory.js").RememberOpts;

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

const tmpRoot = mkdtempSync(join(tmpdir(), "shikkhok-teacher-"));
let n = 0;
const stateFile = () => join(tmpRoot, `s${n++}`, "cohort_state.json");

/** A configured-looking Geniffy that records writes in memory. */
class FakeMemory implements MemoryPort {
  sources = new Map<string, Array<SourceRecord & { text: string }>>();
  calls: Array<{ userId: string; message: string; opts: RememberOpts }> = [];
  private next = 1;
  is_geniffy_configured = () => true;
  isRetryable = () => false;
  buildAttemptMessage = memory.buildAttemptMessage;
  private space(u: string) {
    if (!this.sources.has(u)) this.sources.set(u, []);
    return this.sources.get(u)!;
  }
  async remember(userId: string, message: string, opts: RememberOpts) {
    this.calls.push({ userId, message, opts });
    const existing = this.space(userId).find((s) => s.externalId === opts.externalId);
    if (existing) return existing;
    const src = {
      id: `src_${this.next++}`,
      status: "learned",
      title: opts.title ?? null,
      externalId: opts.externalId,
      labels: memory.deterministicLabels(opts.labels),
      saidAt: new Date(opts.saidAt ?? Date.now()).toISOString(),
      text: message,
    };
    this.space(userId).push(src);
    return src;
  }
  async find_source_by_external_id(u: string, ext: string) {
    return this.space(u).find((s) => s.externalId === ext) ?? null;
  }
  async wait_source_short(u: string, id: string) {
    return this.space(u).find((s) => s.id === id)!;
  }
  async resolve_memories_for_source() {
    return [];
  }
  async correct_misconception_memories() {
    return { corrected: [], missing: [], failed: [] };
  }
  async forget(u: string) {
    this.sources.delete(u);
  }
  async recall() {
    return "";
  }
  async list_all_memories() {
    return [];
  }
  async list_all_sources(u: string) {
    return this.space(u).map(({ text: _t, ...s }) => s);
  }
}

console.log("Shikkhok Part 3 tests");

// ---------------------------------------------------------------------------
await test("1. cohort overview: 12+ students grouped by misconception, ranked by active count; EN & বাংলা plan + worksheet", async () => {
  // cohort + auth allowlist
  const ids = Object.keys(data.STUDENT_PROFILES);
  assert.ok(ids.length >= 12 && ids.length <= 15, `cohort size ${ids.length}`);
  for (const id of ["arjun", "priya", "rohan", "ananya", ...ids]) assert.equal(auth.roleFor(id), "student", id);
  assert.equal(auth.roleFor("teacher"), "teacher");
  assert.equal(auth.roleFor("mallory"), null);
  for (const id of ids) assert.equal(auth.DISPLAY_NAMES[id], data.STUDENT_PROFILES[id]!.name);

  const cohort = data.createInitialStudents();
  assert.equal(cohort.arjun!.attempts.length, 0, "arjun starts clean for the 4-step demo");
  for (const s of Object.values(cohort)) {
    for (const a of s.attempts) {
      const days = tutor.daysBetween(a.date, data.COHORT_REFERENCE_DATE);
      assert.ok(days >= 1 && days <= 10, `${a.id} is ${days} days old`);
      assert.match(a.id, new RegExp(`^seed-${s.id}-\\d+$`));
    }
  }
  const mastered = Object.values(cohort).flatMap((s) => Object.values(s.misconceptions).filter((m) => m.status === "mastered"));
  assert.ok(mastered.length >= 3, "a few mastered cases");
  const styles = new Set(Object.values(data.REASONING_STYLE));
  assert.deepEqual([...styles].sort(), ["banglish", "bn", "en"]);

  // overview from a store with no local file -> synthetic baseline
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  const en = await tutor.getTeacherBatchOverview("en", store);
  assert.equal(en.studentCount, ids.length);
  assert.equal(en.metrics.totalStudents, ids.length);
  const ranked = en.rankedMisconceptions;
  assert.equal(new Set(ranked.map((r) => r.misconception.id)).size, 5, "all 5 traps present");
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i - 1]!.activeStudents.length >= ranked[i]!.activeStudents.length, "ranked by active student count");
  }
  assert.equal(ranked[0]!.misconception.id, "adding_denominators");
  assert.equal(en.metrics.topTrap?.misconceptionId, "adding_denominators");
  assert.equal(en.metrics.activePods, 5);
  const totalActive = ranked.reduce((k, r) => k + r.activeStudents.length, 0);
  const expectedActive = Object.values(cohort).reduce(
    (k, s) => k + Object.values(s.misconceptions).filter((m) => m.status === "active").length,
    0
  );
  assert.equal(totalActive, expectedActive);
  assert.ok(ranked.every((r) => r.activeStudents.every((s) => s.lastReasoning && s.wrongCount >= 1)));

  // plan grounded in top misconceptions + syllabus text (local file when Geniffy is off)
  assert.equal(en.syllabus.groundedIn, "local_syllabus_file");
  assert.ok(en.tomorrowPlan.length >= 3);
  assert.match(en.tomorrowPlan[0]!, /Adding denominators/);
  assert.match(en.tomorrowPlan.join("\n"), /Syllabus: "/);

  const bn = await tutor.getTeacherBatchOverview("bn", store);
  assert.match(bn.tomorrowPlan[0]!, /[ঀ-৿]/, "Bengali plan");
  assert.match(bn.tomorrowPlan[0]!, /অসম হরের ভগ্নাংশে/);

  for (const ov of [en, bn]) {
    const ws = ov.remedialWorksheet;
    assert.ok(ws.sections.length >= 2 && ws.sections.length <= 3);
    assert.equal(ws.sections[0]!.misconceptionId, "adding_denominators");
    for (const s of ws.sections) {
      assert.ok(s.whyStudentsFail && s.workedExample.trapAnswer && s.workedExample.correctAnswer);
      assert.notEqual(s.workedExample.trapAnswer, s.workedExample.correctAnswer);
      assert.equal(s.practice.length, 2);
      for (const p of s.practice) {
        const q = data.findQuestion(p.questionId)!;
        assert.equal(q.misconceptionId, s.misconceptionId);
        assert.notEqual(p.questionId, s.workedExample.questionId);
      }
    }
    assert.equal(ws.answerKey.length, ws.sections.length * 2);
    const keyAt = ws.markdown.lastIndexOf(ov === en ? "Answer key" : "উত্তরমালা");
    assert.ok(keyAt > ws.markdown.lastIndexOf("## "), "answer key is the last section");
  }
  assert.match(bn.remedialWorksheet.markdown, /প্রতিকারমূলক ওয়ার্কশিট/);
});

// ---------------------------------------------------------------------------
await test("2. teacher override: mastered -> active (streak 0) + teacher_observation, store invariants intact", async () => {
  const fake = new FakeMemory();
  const file = stateFile();
  const store = new CohortStore({ file, memory: fake, reconcileIntervalMs: 60_000 });
  await store.load();

  const before = tutor.toStudentState(data.createInitialStudents().rohan!);
  assert.equal(before.misconceptions.bracket_expansion_power!.status, "mastered");

  const res = await tutor.reopenStudentMisconception(
    { studentId: "rohan", misconceptionId: "bracket_expansion_power", note: "Wrote (a+b)² = a² + b² in today's class test" },
    store
  );
  const after = store.getStudent("rohan")!;
  const m = after.misconceptions.bracket_expansion_power!;
  assert.equal(m.status, "active");
  assert.equal(m.streak, 0);
  assert.equal(m.masteredAt, undefined);
  assert.deepEqual(after.attempts, before.attempts, "attempts untouched");
  assert.deepEqual(
    Object.keys(after.misconceptions).sort(),
    Object.keys(before.misconceptions).sort(),
    "other misconceptions untouched"
  );

  // observation recorded locally and in student_rohan via remember(role user)
  assert.equal(res.observation.memoryStatus, "saved");
  assert.equal(res.observation.previousStatus, "mastered");
  const call = fake.calls.find((c) => c.opts.labels.kind === "teacher_observation")!;
  assert.ok(call, "teacher_observation written");
  assert.equal(call.userId, "rohan");
  assert.equal(call.opts.labels.misconception, "bracket_expansion_power");
  assert.equal(call.opts.externalId, `teacher_obs:${res.observation.id}`);
  assert.match(call.message, /class test/);
  assert.equal(res.student.active.some((x) => x.misconceptionId === "bracket_expansion_power"), true);

  await store.flush();
  const disk = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(disk.students.rohan.misconceptions.bracket_expansion_power.status, "active");
  assert.equal(disk.students.rohan.observations.length, 1);

  // the reopen survives a rebuild from Geniffy (time-ordered replay)
  const store2 = new CohortStore({ file, memory: fake });
  await store2.load();
  const sync = await store2.syncStudentsFromGeniffy(["rohan"]);
  assert.equal(sync.results[0]!.status, "refreshed");
  assert.equal(store2.getStudent("rohan")!.misconceptions.bracket_expansion_power!.status, "active");
  assert.equal(store2.getStudent("rohan")!.attempts.length, before.attempts.length, "local attempts kept");

  // the normal mastery loop still works afterwards
  const go = (questionId: string, studentAnswer: string) =>
    tutor.submitAttempt({ studentId: "rohan", questionId, studentAnswer, reasoning: "", sessionDate: "2026-12-14" }, store);
  await go("iden_2", "x² + 6x + 9");
  assert.equal(store.getStudent("rohan")!.misconceptions.bracket_expansion_power!.streak, 1);
  const r = await go("iden_3", "4y² - 20y + 25");
  assert.equal(r.masteryAction, "retired_mastered");

  // validation + local-only mode
  await assert.rejects(
    tutor.reopenStudentMisconception({ studentId: "rohan", misconceptionId: "made_up" }, store),
    /Unknown misconception/
  );
  await assert.rejects(tutor.reopenStudentMisconception({ studentId: "nobody", misconceptionId: "sign_distribution" }, store), /Unknown student/);
  const offline = new CohortStore({ file: stateFile() });
  await offline.load();
  const off = await tutor.reopenStudentMisconception({ studentId: "payel", misconceptionId: "bracket_expansion_power" }, offline);
  assert.equal(off.observation.memoryStatus, "local_only");
  assert.equal(offline.getStudent("payel")!.misconceptions.bracket_expansion_power!.status, "active");
  await Promise.all([store.stop(), store2.stop(), offline.stop()]);
});

// ---------------------------------------------------------------------------
await test("3. RBAC over real HTTP: students get 403 on every teacher route, teacher gets 200", async () => {
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  const server = createApp(store).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const cookieFor = async (userId: string) => {
      const r = await fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      assert.equal(r.status, 200, `login ${userId}`);
      return (r.headers.get("set-cookie") ?? "").split(";")[0]!;
    };
    const student = await cookieFor("arjun");
    const synthetic = await cookieFor("moumita"); // expanded cohort can sign in
    const teacherCookie = await cookieFor("teacher");

    const routes: Array<[string, string, unknown?]> = [
      ["GET", "/api/teacher/batch"],
      ["POST", "/api/teacher/sync", {}],
      ["POST", "/api/teacher/reopen", { studentId: "arjun", misconceptionId: "adding_denominators", note: "test" }],
      ["GET", "/api/teacher/student/arjun"],
      ["GET", "/api/teacher/worksheet"],
      ["POST", "/api/teacher/syllabus/default", {}],
    ];
    const call = (method: string, path: string, cookie: string, body?: unknown) =>
      fetch(`${base}${path}`, {
        method,
        headers: { ...(cookie ? { cookie } : {}), "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });

    for (const [method, path, body] of routes) {
      assert.equal((await call(method, path, student, body)).status, 403, `student ${method} ${path}`);
      assert.equal((await call(method, path, synthetic, body)).status, 403, `moumita ${method} ${path}`);
      assert.equal((await call(method, path, "", body)).status, 401, `anon ${method} ${path}`);
    }
    // student's 403 attempt must not have reopened anything
    assert.equal(store.getStudent("arjun"), null);

    for (const [method, path, body] of routes) {
      const r = await call(method, path, teacherCookie, body);
      assert.equal(r.status, 200, `teacher ${method} ${path}`);
    }
    // payload sanity
    const drill = (await (await call("GET", "/api/teacher/student/priya", teacherCookie)).json()) as any;
    assert.equal(drill.profile.id, "priya");
    assert.ok(drill.timeline.length >= 1 && drill.timeline[0].reasoning);
    const sync = (await (await call("POST", "/api/teacher/sync", teacherCookie, {})).json()) as any;
    assert.equal(sync.sync.skipped, true);
    assert.ok(sync.overview.rankedMisconceptions.length > 0);
    const md = await call("GET", "/api/teacher/worksheet?lang=bn&format=md", teacherCookie);
    assert.match(md.headers.get("content-type") ?? "", /text\/markdown/);
    assert.match(await md.text(), /উত্তরমালা/);
    assert.equal((await call("GET", "/api/teacher/student/nobody", teacherCookie)).status, 400);
    assert.equal((await call("POST", "/api/teacher/reopen", teacherCookie, { studentId: "arjun" })).status, 400);
    // and the teacher is not a student
    assert.equal((await call("GET", "/api/memory/state", teacherCookie)).status, 403);
  } finally {
    server.close();
    await store.stop();
  }
});

// ---------------------------------------------------------------------------
await test("4. add_batch_file idempotency: same externalId -> reused: true, no second upload", async () => {
  const sources: SourceRecord[] = [];
  let uploads = 0;
  let getWorks = true;
  const ops: import("../src/memory.js").BatchFileOps = {
    async getByExternalId(ext) {
      return getWorks ? (sources.find((s) => s.externalId === ext) ?? null) : null;
    },
    async listSources() {
      return [...sources];
    },
    async addFile(_file, opts) {
      uploads++;
      const s: SourceRecord = {
        id: `bsrc_${uploads}`,
        status: "reading",
        title: opts.title ?? opts.filename,
        externalId: opts.externalId,
        labels: { kind: "batch_material" },
        saidAt: null,
      };
      sources.push(s);
      return s;
    },
  };
  const file = new TextEncoder().encode("# syllabus");
  const opts = { filename: "madhyamik_math_syllabus.md", externalId: "batchfile:abc123" };

  const first = await memory.add_batch_file_via(ops, file, opts);
  assert.deepEqual([first.reused, uploads], [false, 1]);
  const second = await memory.add_batch_file_via(ops, file, opts);
  assert.deepEqual([second.reused, uploads, second.source.id], [true, 1, first.source.id]);

  getWorks = false; // found only by scanning sources.list()
  const third = await memory.add_batch_file_via(ops, file, opts);
  assert.deepEqual([third.reused, uploads], [true, 1]);

  sources[0]!.status = "failed"; // a failed source is uploaded again
  const fourth = await memory.add_batch_file_via(ops, file, opts);
  assert.deepEqual([fourth.reused, uploads], [false, 2]);

  const other = await memory.add_batch_file_via(ops, file, { ...opts, externalId: "batchfile:other" });
  assert.equal(other.reused, false);
  assert.equal(uploads, 3);
});

// ---------------------------------------------------------------------------
await test("5. seed without GENIFFY_API_KEY: local cache only, idempotent, keeps live work", async () => {
  const store = new CohortStore({ file: stateFile() });
  const first = await runSeed({ store });
  assert.equal(first.live, false);
  assert.deepEqual(first.errors, []);
  const ids = Object.keys(data.STUDENT_PROFILES);
  for (const id of ids) assert.ok(store.getStudent(id), `${id} seeded`);
  const priya = store.getStudent("priya")!;
  assert.ok(priya.attempts.every((a) => a.memoryStatus === "pending_write" && a.id.startsWith("seed-priya-")));

  // live work survives a re-run (no --reset)
  await tutor.submitAttempt(
    { studentId: "priya", questionId: "frac_3", studentAnswer: "13/15", reasoning: "LCM 15", sessionDate: "2026-12-14" },
    store
  );
  const count = store.getStudent("priya")!.attempts.length;
  await runSeed({ store });
  assert.equal(store.getStudent("priya")!.attempts.length, count, "re-run keeps local attempts");
  await runSeed({ store, reset: true });
  assert.equal(store.getStudent("priya")!.attempts.length, count - 1, "--reset restores the seed");
  await store.stop();
});

rmSync(tmpRoot, { recursive: true, force: true });
console.log(failed ? `\n${failed} test(s) failed` : "\nAll Part 3 tests passed");
process.exit(failed ? 1 : 0);
