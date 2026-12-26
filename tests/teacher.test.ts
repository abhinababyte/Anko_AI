/**
 * Teacher tests: batch radar (whole batch and single exam-subject-chapter scope), reopen
 * override, RBAC, the single-subject cookie lock over real HTTP, syllabus PDFs,
 * batch-file idempotency, seed.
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
const humanize = await import("../src/humanize.js");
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

console.log("অঙ্ক AI teacher tests");

// ---------------------------------------------------------------------------
await test("1. cohort overview: 15 students / 25 traps batch-wide, and a scoped (exam, subject, chapter) radar + plan + worksheet", async () => {
  // cohort + auth allowlist
  const ids = Object.keys(data.STUDENT_PROFILES);
  assert.equal(ids.length, 15, "cohort size");
  const byExam = (e: string) => ids.filter((id) => data.STUDENT_PROFILES[id]!.examId === e).length;
  assert.deepEqual([byExam("madhyamik"), byExam("hs"), byExam("wbjee"), byExam("neet")], [5, 4, 3, 3]);
  for (const id of ["arjun", "priya", "rohan", "ananya", ...ids]) assert.equal(auth.roleFor(id), "student", id);
  assert.deepEqual([...auth.TEACHER_IDS].sort(), ["anirban", "mousumi", "subhajit", "teacher"]);
  for (const id of auth.TEACHER_IDS) {
    assert.equal(auth.roleFor(id), "teacher");
    assert.equal(auth.DISPLAY_NAMES[id], data.TEACHER_PROFILES[id]!.name);
  }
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
  // ---- unscoped: the whole multi-exam batch ----
  const all = await tutor.getTeacherBatchOverview("en", store);
  assert.equal(all.studentCount, 15);
  assert.equal(all.metrics.totalStudents, 15);
  assert.equal(new Set(all.rankedMisconceptions.map((r) => r.misconception.id)).size, 25, "all 25 traps present batch-wide");
  const allActive = Object.values(cohort).reduce(
    (k, s) => k + Object.values(s.misconceptions).filter((m) => m.status === "active").length,
    0
  );
  assert.equal(all.rankedMisconceptions.reduce((k, r) => k + r.activeStudents.length, 0), allActive);
  assert.equal(all.metrics.activePods, all.rankedMisconceptions.filter((r) => r.activeStudents.length > 0).length);
  assert.equal(all.metrics.masteredCount, mastered.length);
  assert.equal(all.syllabus.groundedIn, "local_syllabus_file");
  assert.deepEqual(all.scope, { examId: null, subjectId: null, chapterId: "all" });
  assert.deepEqual(all.chapters, []);
  for (let i = 1; i < all.rankedMisconceptions.length; i++) {
    assert.ok(
      all.rankedMisconceptions[i - 1]!.activeStudents.length >= all.rankedMisconceptions[i]!.activeStudents.length,
      "ranked by active student count"
    );
  }

  // ---- scoped to Madhyamik · Mathematics (what a teacher cookie locks) ----
  const scope = { examId: "madhyamik", subjectId: "mathematics" } as const;
  const en = await tutor.getTeacherBatchOverview("en", store, scope);
  const madhyamikIds = ids.filter((id) => data.STUDENT_PROFILES[id]!.examId === "madhyamik");
  assert.equal(en.studentCount, madhyamikIds.length);
  const ranked = en.rankedMisconceptions;
  assert.ok(ranked.every((r) => r.misconception.examId === "madhyamik" && r.misconception.subjectId === "mathematics"), "only this subject's traps");
  assert.equal(new Set(ranked.map((r) => r.misconception.id)).size, 5, "the 5 Madhyamik maths traps");
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i - 1]!.activeStudents.length >= ranked[i]!.activeStudents.length, "ranked by active student count");
  }
  assert.equal(ranked[0]!.misconception.id, "adding_denominators");
  assert.equal(en.metrics.topTrap?.misconceptionId, "adding_denominators");
  assert.equal(en.metrics.activePods, 5);
  const totalActive = ranked.reduce((k, r) => k + r.activeStudents.length, 0);
  const expectedActive = madhyamikIds.reduce(
    (k, id) =>
      k +
      Object.values(cohort[id]!.misconceptions).filter(
        (m) => m.status === "active" && data.MISCONCEPTIONS[m.misconceptionId]!.subjectId === "mathematics"
      ).length,
    0
  );
  assert.equal(totalActive, expectedActive);
  assert.ok(ranked.every((r) => r.activeStudents.every((s) => s.lastReasoning && s.wrongCount >= 1)));
  assert.ok(ranked.every((r) => r.activeStudents.every((s) => data.STUDENT_PROFILES[s.id]!.examId === "madhyamik")));
  assert.deepEqual(en.scope, { examId: "madhyamik", subjectId: "mathematics", chapterId: "all" });
  assert.deepEqual(en.chapters.map((c) => c.id), data.chaptersFor("madhyamik", "mathematics").map((c) => c.id));
  assert.equal(en.subjectSyllabus?.pdfFilename, "madhyamik-mathematics.pdf");

  // plan grounded in top misconceptions + the subject's official syllabus summary (Geniffy off)
  assert.equal(en.syllabus.groundedIn, "subject_syllabus_summary");
  assert.ok(en.tomorrowPlan.length >= 3);
  assert.match(en.tomorrowPlan[0]!, /Adding denominators/);
  assert.match(en.tomorrowPlan.join("\n"), /Syllabus: "/);

  // ---- chapter filter: Ratio and Proportion holds only the fractions trap ----
  const ch = await tutor.getTeacherBatchOverview("en", store, { ...scope, chapterId: "m_ratio" });
  assert.deepEqual(ch.rankedMisconceptions.map((r) => r.misconception.id), ["adding_denominators"]);
  assert.equal(ch.scope.chapterId, "m_ratio");
  assert.ok(ch.remedialWorksheet.sections.every((s) => s.misconceptionId === "adding_denominators"));
  const chWs = await tutor.getTeacherWorksheet("en", store, { ...scope, chapterId: "m_ratio" });
  assert.deepEqual(chWs.sections.map((s) => s.misconceptionId), ["adding_denominators"]);
  assert.match(chWs.title, /Madhyamik · Mathematics · Ratio and Proportion/);
  // "all" = no chapter filter; a chapter of another subject is rejected
  assert.equal((await tutor.getTeacherBatchOverview("en", store, { ...scope, chapterId: "all" })).rankedMisconceptions.length, 5);
  await assert.rejects(
    tutor.getTeacherBatchOverview("en", store, { ...scope, chapterId: "ps_gas" }),
    (e: unknown) => e instanceof tutor.ScopeError && e.status === 400
  );

  // ---- other scopes stay inside their own exam and subject ----
  for (const { examId, subjectId } of data.examSubjectPairs()) {
    const ov = await tutor.getTeacherBatchOverview("en", store, { examId, subjectId });
    assert.equal(ov.studentCount, ids.filter((id) => data.STUDENT_PROFILES[id]!.examId === examId).length, `${examId}/${subjectId} cohort`);
    assert.ok(ov.rankedMisconceptions.every((r) => r.misconception.examId === examId && r.misconception.subjectId === subjectId));
    assert.ok(ov.remedialWorksheet.sections.every((s) => data.MISCONCEPTIONS[s.misconceptionId]!.subjectId === subjectId));
    assert.ok(ov.tomorrowPlan.length >= 1);
  }
  const wbjeePhys = await tutor.getTeacherBatchOverview("en", store, { examId: "wbjee", subjectId: "physics" });
  assert.deepEqual(wbjeePhys.rankedMisconceptions.map((r) => r.misconception.id), ["rms_vs_peak"]);
  assert.match(wbjeePhys.tomorrowPlan[0]!, /RMS/);

  const bn = await tutor.getTeacherBatchOverview("bn", store, scope);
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
  const off = await tutor.reopenStudentMisconception({ studentId: "nandini", misconceptionId: "enzyme_inhibition_type" }, offline);
  assert.equal(off.observation.memoryStatus, "local_only");
  assert.equal(offline.getStudent("nandini")!.misconceptions.enzyme_inhibition_type!.status, "active");

  // with a teacher scope: other exam's student 403, other subject's trap 403, own subject 200
  const scopeErr = (code: string) => (e: unknown) => e instanceof tutor.ScopeError && e.status === 403 && e.code === code;
  const neetBio = { examId: "neet", subjectId: "biology" } as const;
  await assert.rejects(
    tutor.reopenStudentMisconception({ studentId: "rohan", misconceptionId: "bracket_expansion_power" }, offline, neetBio),
    scopeErr("forbidden_exam_scope")
  );
  await assert.rejects(
    tutor.reopenStudentMisconception({ studentId: "payel", misconceptionId: "mole_mass_confusion" }, offline, neetBio),
    scopeErr("forbidden_subject_scope")
  );
  assert.throws(() => tutor.getTeacherStudentDrilldown("arjun", offline, neetBio), scopeErr("forbidden_exam_scope"));
  const drill = tutor.getTeacherStudentDrilldown("payel", offline, neetBio);
  assert.ok(drill.active.every((r) => r.subjectId === "biology") && drill.active.length >= 1);
  assert.ok(drill.timeline.every((a) => a.subjectId === "biology"), "timeline only shows Biology attempts");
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
      ["POST", "/api/teacher/syllabus/subject", {}],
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

// ---------------------------------------------------------------------------
await test("6. single-subject teacher lock over HTTP: login validation, scoped radar, syllabus PDFs, 403 across exams / subjects", async () => {
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  const server = createApp(store).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const login = async (body: Record<string, unknown>) => {
      const r = await fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      return { status: r.status, body: (await r.json()) as Record<string, any>, cookie: (r.headers.get("set-cookie") ?? "").split(";")[0]! };
    };
    // invalid teacher scopes are refused with 400 and no cookie
    for (const [body, error] of [
      [{ userId: "anirban", exam: "hs", subject: "history" }, "invalid_exam_subject"],
      [{ userId: "anirban", exam: "wbjee", subject: "biology" }, "invalid_exam_subject"],
      [{ userId: "anirban", exam: "neet", subject: "mathematics" }, "invalid_exam_subject"],
      [{ userId: "anirban", exam: "wbjee" }, "subject_required"],
      [{ userId: "anirban", subject: "physics" }, "exam_required"],
      [{ userId: "anirban", exam: "cbse", subject: "physics" }, "invalid_exam"],
      [{ userId: "anirban", exam: "wbjee", subject: "astrology" }, "invalid_exam_subject"],
    ] as const) {
      const r = await login(body);
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.equal(r.body.error, error, JSON.stringify(body));
      assert.equal(r.cookie, "", "no cookie on a refused login");
    }
    assert.equal((await login({ userId: "mallory", exam: "wbjee", subject: "physics" })).status, 401);

    // Anirban Sir locked to WBJEE · Physics
    const t = await login({ userId: "anirban", exam: "wbjee", subject: "physics" });
    assert.equal(t.status, 200);
    assert.deepEqual([t.body.role, t.body.exam, t.body.subject, t.body.displayName], ["teacher", "wbjee", "physics", "Anirban Sir"]);
    const get = (path: string, cookie = t.cookie) => fetch(`${base}${path}`, { headers: { cookie } });
    const post = (path: string, body: unknown, cookie = t.cookie) =>
      fetch(`${base}${path}`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
    const me = (await (await get("/api/auth/me")).json()) as any;
    assert.deepEqual([me.exam, me.subject], ["wbjee", "physics"]);
    const sess = (await (await get("/api/auth/session")).json()) as any;
    assert.deepEqual([sess.exam, sess.subject], ["wbjee", "physics"]);

    const batchRes = await get("/api/teacher/batch");
    assert.equal(batchRes.status, 200);
    const batch = (await batchRes.json()) as any;
    assert.deepEqual(batch.scope, { examId: "wbjee", subjectId: "physics", chapterId: "all" });
    assert.equal(batch.studentCount, 3);
    assert.ok(batch.rankedMisconceptions.every((r: any) => r.misconception.examId === "wbjee" && r.misconception.subjectId === "physics"));
    assert.deepEqual(batch.chapters.map((c: any) => c.id), data.chaptersFor("wbjee", "physics").map((c) => c.id));
    // query params can never widen the cookie's scope
    const widened = (await (await get("/api/teacher/batch?exam=madhyamik&subject=mathematics&examId=neet")).json()) as any;
    assert.deepEqual([widened.scope.examId, widened.scope.subjectId], ["wbjee", "physics"]);
    const chapter = (await (await get("/api/teacher/batch?chapter=wp_emi_ac")).json()) as any;
    assert.equal(chapter.scope.chapterId, "wp_emi_ac");
    assert.deepEqual(chapter.rankedMisconceptions.map((r: any) => r.misconception.id), ["rms_vs_peak"]);
    assert.equal((await get("/api/teacher/batch?chapter=m_ratio")).status, 400, "chapter of another subject");

    const wsRes = await get("/api/teacher/worksheet");
    assert.equal(wsRes.status, 200);
    const ws = (await wsRes.json()) as any;
    assert.deepEqual([ws.scope.examId, ws.scope.subjectId], ["wbjee", "physics"]);
    assert.ok(ws.chapters.length > 0);
    assert.ok(ws.sections.every((s: any) => s.misconceptionId === "rms_vs_peak"));
    const md = await get("/api/teacher/worksheet?format=md");
    assert.match(md.headers.get("content-disposition") ?? "", /remedial-worksheet-wbjee-physics-en-/);

    // syllabus PDF: own subject inline / download; another subject or exam -> 403
    const pdf = await get("/api/syllabus/pdf?exam=wbjee&subject=physics");
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.match(pdf.headers.get("content-disposition") ?? "", /^inline; filename="wbjee-physics\.pdf"/);
    assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
    const dl = await get("/api/syllabus/pdf?download=1");
    assert.equal(dl.status, 200, "defaults to the cookie's (exam, subject)");
    assert.match(dl.headers.get("content-disposition") ?? "", /^attachment; filename="wbjee-physics\.pdf"/);
    for (const q of ["exam=wbjee&subject=chemistry", "exam=neet&subject=physics", "subject=mathematics", "exam=madhyamik"]) {
      const r = await get(`/api/syllabus/pdf?${q}`);
      assert.equal(r.status, 403, q);
      assert.equal(((await r.json()) as any).error, "forbidden_subject_scope");
    }

    // drill-down + reopen: wrong exam / wrong subject -> 403, own subject -> 200
    const drillOther = await get("/api/teacher/student/arjun");
    assert.equal(drillOther.status, 403);
    assert.equal(((await drillOther.json()) as any).error, "forbidden_exam_scope");
    const drillOwn = (await (await get("/api/teacher/student/tanisha")).json()) as any;
    assert.ok(drillOwn.active.length >= 1 && drillOwn.active.every((r: any) => r.subjectId === "physics"));
    assert.ok(drillOwn.timeline.every((a: any) => a.subjectId === "physics"));
    const reopenOtherSubject = await post("/api/teacher/reopen", { studentId: "tanisha", misconceptionId: "relation_count" });
    assert.equal(reopenOtherSubject.status, 403);
    assert.equal(((await reopenOtherSubject.json()) as any).error, "forbidden_subject_scope");
    const reopenOtherExam = await post("/api/teacher/reopen", { studentId: "arjun", misconceptionId: "adding_denominators" });
    assert.equal(reopenOtherExam.status, 403);
    assert.equal(((await reopenOtherExam.json()) as any).error, "forbidden_exam_scope");
    assert.equal(store.getStudent("tanisha"), null, "a refused reopen writes nothing");
    const reopenOwn = await post("/api/teacher/reopen", { studentId: "arnab", misconceptionId: "rms_vs_peak", note: "board work" });
    assert.equal(reopenOwn.status, 200);

    // the subject syllabus summary goes to the batch space with a scoped, content-addressed externalId
    const sync = await post("/api/teacher/syllabus/subject", {});
    assert.equal(sync.status, 200);
    const synced = (await sync.json()) as any;
    assert.deepEqual([synced.examId, synced.subjectId, synced.geniffyConfigured], ["wbjee", "physics", false]);
    assert.match(synced.externalId, /^batchfile:syllabus:wbjee:physics:[0-9a-f]{32}$/);
    const again = (await (await post("/api/teacher/syllabus/subject", {})).json()) as any;
    assert.equal(again.externalId, synced.externalId, "stable externalId -> idempotent upload");

    // a legacy teacher login (no scope) is locked to Madhyamik · Mathematics
    const legacy = await login({ userId: "teacher" });
    assert.deepEqual([legacy.body.exam, legacy.body.subject], ["madhyamik", "mathematics"]);
    assert.equal((await get("/api/syllabus/pdf", legacy.cookie)).status, 200);
    assert.equal((await get("/api/teacher/student/arjun", legacy.cookie)).status, 200);

    // students: any subject of their own exam; another exam -> 403; a subject outside it -> 400
    const subham = await login({ userId: "subham", exam: "neet" });
    const bio = await get("/api/syllabus/pdf?exam=neet&subject=biology", subham.cookie);
    assert.equal(bio.status, 200);
    assert.equal(Buffer.from(await bio.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
    assert.equal((await get("/api/syllabus/pdf?subject=physics&download=true", subham.cookie)).status, 200);
    const cross = await get("/api/syllabus/pdf?exam=madhyamik&subject=mathematics", subham.cookie);
    assert.equal(cross.status, 403);
    assert.equal(((await cross.json()) as any).error, "forbidden_exam_scope");
    assert.equal((await get("/api/syllabus/pdf?exam=neet&subject=history", subham.cookie)).status, 400);
    assert.equal((await get("/api/syllabus/pdf?exam=neet", subham.cookie)).status, 400, "subject required");
    assert.equal((await get("/api/syllabus/pdf?exam=neet&subject=biology", "")).status, 401);
    assert.equal((await get("/api/teacher/batch", subham.cookie)).status, 403, "students never reach teacher routes");
  } finally {
    server.close();
    await store.stop();
  }
});

// ---------------------------------------------------------------------------
await test("7. POST /api/teacher/ask: read-only class-prep copilot, locked to the cookie's (exam, subject) + chapter", async () => {
  const fake = new FakeMemory(); // a configured-looking memory port: any write would show up in fake.calls
  const file = stateFile();
  const store = new CohortStore({ file, memory: fake, reconcileIntervalMs: 60_000 });
  await store.load();
  const statsBefore = JSON.stringify(store.stats());
  const server = createApp(store).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const login = async (body: Record<string, unknown>) =>
      ((await fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      })).headers.get("set-cookie") ?? "").split(";")[0]!;
    const teacher = await login({ userId: "anirban", exam: "wbjee", subject: "physics" });
    const student = await login({ userId: "tanisha" });
    const ask = async (cookie: string, body: Record<string, unknown>) => {
      const r = await fetch(`${base}/api/teacher/ask`, {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      return { status: r.status, body: (await r.json()) as Record<string, any> };
    };

    assert.equal((await ask(student, { question: "Which mistake is hurting most?" })).status, 403, "students cannot use the teacher copilot");
    assert.equal((await ask("", { question: "hi" })).status, 401);
    const empty = await ask(teacher, { question: "   " });
    assert.equal(empty.status, 400);
    assert.equal(empty.body.error, "question_required");

    // everything outside WBJEE · Physics must never appear: other traps, other exams' students
    const foreign = Object.values(data.MISCONCEPTIONS).filter((m) => !(m.examId === "wbjee" && m.subjectId === "physics"));
    const otherStudents = Object.values(data.STUDENT_PROFILES).filter((p) => p.examId !== "wbjee").map((p) => p.name.split(" ")[0]!);
    const noLeak = (text: string, label: string) => {
      for (const m of foreign) {
        assert.ok(!text.includes(m.titleEn) && !text.includes(m.titleBn), `${label}: leaked ${m.id}`);
      }
      for (const name of otherStudents) assert.ok(!new RegExp(`\\b${name}\\b`).test(text), `${label}: leaked student ${name}`);
    };

    const prompts = [
      ["en", "Which mistake is hurting most students, and how should I open tomorrow's class?", /RMS|peak/i],
      ["en", "Give a 2-minute blackboard trap vs. correct example for our top mistake.", /Trap: .*\n?.*Correct: /s],
      ["en", "Who is still stuck, who already mastered it, and what exit check should I ask?", /still stuck: .*(Arnab|Tanisha)/],
      ["en", "Explain the main trap in simple বাংলা so I can dictate a short note in class.", /[ঀ-৿]/],
      ["bn", "কোন ভুলটা সবচেয়ে বেশি ছাত্রছাত্রীর ক্ষতি করছে? আগামীকাল ক্লাস কীভাবে শুরু করব?", /[ঀ-৿]/],
      ["en", "What should I know about alternating current in this batch?", /RMS|peak/i],
    ] as const;
    for (const [language, question, expect] of prompts) {
      const r = await ask(teacher, { question, language, examId: "madhyamik", subjectId: "mathematics" });
      assert.equal(r.status, 200, question);
      assert.equal(r.body.saved, false);
      assert.equal(r.body.source, "local");
      assert.deepEqual([r.body.scope.examId, r.body.scope.subjectId], ["wbjee", "physics"], "body exam/subject never override the cookie");
      assert.match(r.body.answer, expect, `${language}: ${question} -> ${r.body.answer}`);
      noLeak(r.body.answer, question);
      noLeak(r.body.systemPrompt, `prompt for ${question}`);
      assert.match(r.body.systemPrompt, /<memory scope="teacher_batch">/);
      assert.match(r.body.systemPrompt, /WBJEE · Physics/);
    }

    // chapter filter: a valid chapter of the locked subject narrows the scope; another subject's chapter is a 400
    const ch = await ask(teacher, { question: "Which mistake is hurting most students?", chapterId: "wp_emi_ac" });
    assert.equal(ch.status, 200);
    assert.equal(ch.body.scope.chapterId, "wp_emi_ac");
    // a chapter of the locked subject with no tracked trap answers honestly instead of borrowing another chapter's data
    const quiet = await ask(teacher, { question: "Which mistake is hurting most students?", chapterId: "wp_mechanics" });
    assert.equal(quiet.status, 200);
    assert.equal(quiet.body.scope.chapterId, "wp_mechanics");
    assert.match(quiet.body.answer, /No active mistakes are recorded for WBJEE · Physics · Kinematics/);
    assert.equal((await ask(teacher, { question: "hi", chapterId: "m_ratio" })).status, 400, "chapter of another exam/subject");
    assert.equal((await ask(teacher, { question: "hi", chapterId: "wc_solid_state" })).status, 400, "chapter of another subject");

    // read-only: no Geniffy write, no store change
    assert.equal(fake.calls.length, 0, "no remember()/addFile() calls");
    assert.equal(JSON.stringify(store.stats()), statsBefore, "store stats unchanged");
    for (const id of Object.keys(data.STUDENT_PROFILES)) assert.equal(store.getStudent(id), null, `${id} not materialised`);
  } finally {
    server.close();
    await store.stop();
  }
});

// ---------------------------------------------------------------------------
await test("8. confidence reaches Geniffy labels and the teacher view; reopen after mastery counts as a relapse", async () => {
  const fake = new FakeMemory();
  const store = new CohortStore({ file: stateFile(), memory: fake, reconcileIntervalMs: 60_000 });
  await store.load();
  await tutor.resetDemoCohort(store);
  const tag = "bracket_expansion_power";
  const scope = { examId: "madhyamik", subjectId: "mathematics" } as const;
  const row = () => [...drill().active, ...drill().mastered].find((r) => r.misconceptionId === tag)!;
  const drill = () => tutor.getTeacherStudentDrilldown("rohan", store, scope);
  const ranked = async () => (await tutor.getTeacherBatchOverview("en", store, scope)).rankedMisconceptions.find((r) => r.misconception.id === tag)!;
  const go = (questionId: string, studentAnswer: string, sessionDate: string, confidence?: "sure" | "unsure") =>
    tutor.submitAttempt({ studentId: "rohan", questionId, studentAnswer, reasoning: "", sessionDate, confidence }, store);

  // the seeded history has no ratings
  assert.deepEqual([row().status, row().confidentBlindSpots, row().relapseCount, row().lastConfidence], ["mastered", 0, 0, null]);
  assert.equal((await ranked()).confidentBlindSpots, 0);
  assert.equal(drill().journey.length, drill().timeline.length);

  const wrong = await go("iden_1", "a² - b²", "2026-12-14", "sure");
  const right = await go("iden_2", "x² + 6x + 9", "2026-12-15", "unsure");
  await go("iden_3", "4y² - 20y + 25", "2026-12-16");
  await store.tick();
  await store.flush();
  const labels = (id: string | null) => memory.deterministicLabels(fake.calls.find((c) => c.opts.externalId === `attempt:${id}`)!.opts.labels);
  const w = labels(wrong.attempt.id);
  assert.deepEqual([w.confidence, w.confident_slip, w.fragile_solve], ["sure", "true", undefined]);
  const r = labels(right.attempt.id);
  assert.deepEqual([r.confidence, r.confident_slip, r.fragile_solve], ["unsure", undefined, "true"]);
  const plain = fake.calls.find((c) => c.opts.labels.question_id === "iden_3")!.opts.labels;
  assert.ok(!("confidence" in plain) && !("confident_slip" in plain) && !("fragile_solve" in plain), "no labels without a rating");

  // teacher radar and drill-down
  assert.deepEqual([row().status, row().confidentBlindSpots, row().fragileSolves, row().relapseCount], ["mastered", 1, 1, 1]);
  const radar = await ranked();
  assert.equal(radar.confidentBlindSpots, 1);
  assert.equal(radar.masteredStudents.find((s) => s.id === "rohan")!.confidentBlindSpots, 1);
  const node = drill().journey.find((e) => e.id === wrong.attempt.id)!;
  assert.deepEqual(node.badges, ["relapsed", "confident_blind_spot"]);
  assert.match(node.sourceId!, /^src_/);

  // mastered -> teacher reopen
  const { observation } = await tutor.reopenStudentMisconception({ studentId: "rohan", misconceptionId: tag, note: "Same slip in class" }, store, scope);
  assert.deepEqual([row().status, row().relapseCount], ["active", 2]);
  const last = drill().journey.at(-1)!;
  assert.deepEqual([last.id, last.badges, last.note, last.sourceId], [observation.id, ["reopened"], "Same slip in class", observation.geniffySourceId]);
  // reopening a trap the student never had is shown, but is not a relapse
  const fresh = await tutor.reopenStudentMisconception({ studentId: "rohan", misconceptionId: "trig_ratio_swap" }, store, scope);
  assert.equal(fresh.student.active.find((x) => x.misconceptionId === "trig_ratio_swap")!.relapseCount, 0);

  // ratings survive a rebuild from Geniffy alone (labels are the only copy)
  const rebuilt = new CohortStore({ file: stateFile(), memory: fake });
  await rebuilt.load();
  const back = await rebuilt.reconstructStudentFromGeniffy("rohan");
  assert.equal(back.attempts.find((a) => a.id === wrong.attempt.id)!.confidence, "sure");
  assert.ok(!("confidence" in back.attempts.find((a) => a.questionId === "iden_3")!));
  await Promise.all([store.stop(), rebuilt.stop()]);
});

// ---------------------------------------------------------------------------
await test("9. clean teacher text: counts, rule labels, syllabus isolation, no batch id, no internal ids", async () => {
  // plural
  assert.deepEqual([0, 1, 2].map(humanize.studentCount), ["0 students", "1 student", "2 students"]);

  // "Rule:" label
  for (const [raw, clean] of [
    ["Rule: Peak = √2 × RMS", "Peak = √2 × RMS"],
    ["rule: Rule: x", "x"],
    ["Core Rule (Taking Square Roots): If x² = k", "If x² = k"],
    ["নিয়ম: আগে ল.সা.গু. নাও", "আগে ল.সা.গু. নাও"],
    ["Ruler and compass", "Ruler and compass"],
  ]) {
    assert.equal(humanize.stripRuleLabel(raw!), clean);
  }

  // internal ids never reach the reader
  assert.equal(
    humanize.humanizeIds('Question quad_2: Find all real roots. You slipped on question iden_1 (quad_2), the "bracket_expansion_power" trap.'),
    `Question: Find all real roots. You slipped on an Algebraic Identities question, the "${data.MISCONCEPTIONS.bracket_expansion_power!.titleEn}" trap.`
  );
  assert.doesNotMatch(humanize.humanizeIds("তুমি quad_2 প্রশ্নে `quadratic_missing_root` ভুল করেছিলে", "bn"), /[a-z]+_/);
  assert.equal(humanize.humanizeIds("x_1 + x_2 = 5, and log_2 8 = 3"), "x_1 + x_2 = 5, and log_2 8 = 3", "maths is left alone");
  for (const e of data.SYLLABI) assert.doesNotMatch(e.titleEn + e.titleBn, /WBJEEB\s+WBJEE/);

  // the web app does the same for memory text it renders (a variable path keeps the web files out of this tsconfig)
  const webFile = "../web/src/lib/humanize.ts";
  const web = await import(webFile);
  const boot = { misconceptions: data.MISCONCEPTIONS, questions: data.QUESTION_BANK.map(({ id, topic }) => ({ id, topic })) };
  assert.equal(
    web.humanizeMemory('Question iden_1: Expand. Earlier I made the "bracket_expansion_power" mistake on question iden_1.', boot, "en"),
    `Question: Expand. Earlier I made the "${data.MISCONCEPTIONS.bracket_expansion_power!.titleEn}" mistake on an Algebraic Identities question.`
  );
  assert.equal(web.humanizeMemory("On question quad_2 you kept one root.", boot, "en"), "On a Quadratic Equations question you kept one root.");
  assert.equal(web.trapTitle("some_new_trap", boot, "en"), "Some New Trap");
  assert.doesNotMatch(web.humanizeMemory("Attempt on quad_2", boot, "bn"), /quad/);

  // shared batch space: only this exam AND subject
  const src = (id: string, title: string, externalId: string, labels: Record<string, string> = {}) => ({ id, status: "learned", title, externalId, labels, saidAt: null });
  const phys = src("a", "WBJEEB WBJEE · Physics — Official Syllabus (Class XI + XII)", "batchfile:syllabus:wbjee:physics:1", { exam: "wbjee", subject: "physics" });
  const all = [
    phys,
    src("b", "WBBSE Madhyamik & Foundation Math Syllabus", "batchfile:2"),
    src("c", "NEET Physics", "batchfile:syllabus:neet:physics:3"),
    src("d", "WBJEE Chemistry", "batchfile:notes:wbjee:chemistry:4"),
    src("e", "old notes.pdf", "batchfile:5"),
  ];
  const wbjee = { examId: "wbjee", subjectId: "physics" } as const;
  assert.deepEqual(all.filter((s) => tutor.sourceInScope(s, wbjee)).map((s) => s.id), ["a"]);
  assert.deepEqual(all.filter((s) => tutor.sourceInScope(s, { examId: "madhyamik", subjectId: "mathematics" })).map((s) => s.id), ["b"]);
  const scoped = tutor.scopeBatchContext(
    {
      sources: all,
      contextText: [
        "- Peak is √2 times RMS.  [WBJEEB WBJEE · Physics — Official Syllabus…, 2026-12-18]",
        "- Add only numerators.  [WBBSE Madhyamik & Foundation Math Syllabus, 2026-12-18]",
        "- A note without a source.",
      ].join("\n"),
    },
    wbjee
  );
  assert.deepEqual(scoped.sources, [phys]);
  assert.match(scoped.contextText, /^- Peak is/);
  assert.doesNotMatch(scoped.contextText, /Madhyamik|without a source/);

  // every locked subject, both languages: the text a teacher reads
  const store = new CohortStore({ file: stateFile(), reconcileIntervalMs: 60_000 });
  await store.load();
  await tutor.resetDemoCohort(store);
  for (const { examId, subjectId } of data.examSubjectPairs()) {
    for (const lang of ["en", "bn"] as const) {
      const ov = await tutor.getTeacherBatchOverview(lang, store, { examId, subjectId });
      const ws = await tutor.getTeacherWorksheet(lang, store, { examId, subjectId });
      const text = [...ov.tomorrowPlan, ws.markdown, ov.batchContext.contextText, ...ov.rankedMisconceptions.flatMap((r) => [r.syllabusLine, r.syllabusLineBn])].join("\n");
      assert.doesNotMatch(text, /madhyamik_2026|\b1 students|WBJEEB\s+WBJEE|not configured/, `${examId} ${subjectId} ${lang}`);
      assert.doesNotMatch(text, /(Rule|Syllabus|নিয়ম|সিলেবাস)["*:\s]*:\W*(Core )?(Rule|নিয়ম)\b/i, `${examId} ${subjectId} ${lang}`);
      assert.equal(ws.batchLabel, `${data.EXAM_META[examId][lang === "bn" ? "shortBn" : "shortEn"]} · ${data.SUBJECT_META[subjectId][lang === "bn" ? "nameBn" : "nameEn"]}`);
      if (lang === "bn") for (const s of ws.sections) assert.match(s.syllabusLine ?? "", /[\u0980-\u09FF]/);
    }
  }
  await store.stop();
});

// ---------------------------------------------------------------------------
await test("10. addresses: the web app opens on its own paths, unknown /api routes stay JSON 404, a URL never grants access", async () => {
  const store = new CohortStore({ file: stateFile() });
  await store.load();
  const server = createApp(store).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const home = await (await fetch(`${base}/`)).text();
    assert.match(home, /<div id="root"><\/div>/);
    for (const path of ["/login", "/student", "/student/madhyamik/mathematics", "/teacher", "/teacher/wbjee/physics", "/teacher/neet/biology?x=1"]) {
      const r = await fetch(`${base}${path}`);
      assert.equal(r.status, 200, path);
      assert.match(r.headers.get("content-type") ?? "", /^text\/html/, path);
      assert.equal(await r.text(), home, `${path} is the same page, with nothing about the user in it`);
    }

    for (const [path, method] of [["/api/does-not-exist", "GET"], ["/api", "GET"], ["/api/student/madhyamik/mathematics", "GET"], ["/api/does-not-exist", "POST"]] as const) {
      const r = await fetch(`${base}${path}`, { method });
      assert.equal(r.status, 404, path);
      assert.deepEqual(await r.json(), { error: "not_found" });
    }
    // a missing file is a 404, not the page under a wrong name; real files are still served
    for (const path of ["/assets/missing.js", "/students", "/nope"]) assert.equal((await fetch(`${base}${path}`)).status, 404, path);
    assert.match((await fetch(`${base}/favicon-32.png`)).headers.get("content-type") ?? "", /^image\/png/);

    // the cookie decides, whatever page the request says it comes from
    const referer = `${base}/teacher/wbjee/physics`;
    assert.equal((await fetch(`${base}/api/teacher/batch`, { headers: { referer } })).status, 401);
    const login = await fetch(`${base}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ userId: "arjun" }) });
    const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0]!;
    assert.equal((await fetch(`${base}/api/teacher/batch`, { headers: { cookie, referer } })).status, 403);
  } finally {
    server.close();
    await store.stop();
  }

  // the browser side of the same addresses
  const routesFile = "../web/src/lib/routes.ts";
  const routes = await import(routesFile);
  const student = { role: "student", exam: "madhyamik", subject: null } as const;
  assert.equal(routes.pathForUser(student, "physical_science"), "/student/madhyamik/physical_science");
  assert.equal(routes.pathForUser(student, null), "/student/madhyamik");
  assert.equal(routes.pathForUser({ ...student, exam: null }, "mathematics"), "/student");
  assert.equal(routes.pathForUser({ role: "teacher", exam: "wbjee", subject: "physics" }, "chemistry"), "/teacher/wbjee/physics", "a teacher's subject is the locked one");
  assert.deepEqual(routes.parseRoute("/student/Madhyamik/mathematics/"), { kind: "student", exam: "madhyamik", subject: "mathematics" });
  assert.deepEqual(["/", "/login", "/teacher", "/students/x", "/%zz"].map((p) => routes.parseRoute(p).kind), ["home", "login", "teacher", "home", "home"]);
});

rmSync(tmpRoot, { recursive: true, force: true });
console.log(failed ? `\n${failed} test(s) failed` : "\nAll teacher tests passed");
process.exit(failed ? 1 : 0);
