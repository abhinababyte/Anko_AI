/**
 * Part 2 tests: deterministic grading (EN / বাংলা / Banglish), Memory OFF vs ON,
 * evidence card, streak reset, retired misconceptions, and read-only Ask.
 * Run with: bun run tests/tutor.test.ts
 *
 * Everything here is offline and deterministic: LLM keys are removed and
 * Geniffy is disabled, so the built-in engine and the local CohortStore drive
 * every answer.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;
process.env.GENIFFY_API_KEY = ""; // offline: no reads/writes to the real memory service
process.env.SESSION_SECRET ??= "test-secret-0123456789abcdef0123456789abcdef";

const data = await import("../src/data.js");
const tutor = await import("../src/tutor.js");
const { CohortStore } = await import("../src/store.js");
const { createApp } = await import("../src/server.js");
// src/server.ts imports dotenv/config, which re-loads unset keys from .env; re-clear for offline determinism.
delete process.env.GEMINI_API_KEY;
delete process.env.OPENAI_API_KEY;
process.env.GENIFFY_API_KEY = "";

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

const tmpRoot = mkdtempSync(join(tmpdir(), "shikkhok-tutor-"));
let storeN = 0;
async function freshStore() {
  const store = new CohortStore({ file: join(tmpRoot, `s${storeN++}`, "cohort_state.json"), reconcileIntervalMs: 60_000 });
  await store.load();
  return store;
}

console.log("Shikkhok Part 2 tests");

// ---------------------------------------------------------------------------
await test("0. curriculum: 5 misconceptions x 3 variants, chips in EN/বাংলা/Banglish", () => {
  const ids = Object.keys(data.MISCONCEPTIONS).sort();
  assert.deepEqual(ids, [
    "adding_denominators",
    "bracket_expansion_power",
    "quadratic_missing_root",
    "sign_distribution",
    "trig_ratio_swap",
  ]);
  assert.equal(data.QUESTION_BANK.length, 15);
  assert.ok(!data.QUESTION_BANK.some((q) => q.misconceptionId === "spoken_pronunciation_slip"));
  for (const id of ids) {
    const variants = data.questionsFor(id);
    assert.equal(variants.length, 3, `${id} has 3 variants`);
    assert.equal(new Set(variants.map((q) => q.promptEn)).size, 3, `${id} variants are distinct`);
  }
  for (const q of data.QUESTION_BANK) {
    for (const lang of ["en", "bn", "banglish"] as const) {
      assert.ok(q.reasoningChips[lang].length >= 2, `${q.id} has ${lang} chips`);
    }
    // canonical answer must grade as correct; every trap answer must grade as the trap
    assert.equal(tutor.gradeAttempt(q.id, q.canonicalAnswer, "")!.correct, true, `${q.id} canonical`);
    for (const trap of q.commonTrapAnswers) {
      const g = tutor.gradeAttempt(q.id, trap, "")!;
      assert.equal(g.correct, false);
      assert.equal(g.diagnosis.source, "trap_answer", `${q.id} trap ${trap}`);
    }
  }
  assert.equal(data.MISCONCEPTIONS.bracket_expansion_power!.topic, "Algebraic Identities");
});

// ---------------------------------------------------------------------------
await test("1. all 5 traps diagnosed from English, বাংলা and Banglish reasoning (LLM keys unset)", () => {
  assert.equal(process.env.GEMINI_API_KEY, undefined);
  assert.equal(process.env.OPENAI_API_KEY, undefined);

  // wrong answers that are NOT listed traps, so only the reasoning can identify the misconception
  const cases: Array<[string, string, Record<"en" | "bn" | "banglish", string>, string]> = [
    [
      "frac_2",
      "3/10",
      { en: "I added the denominators 4 and 6", bn: "আমি হর যোগ করেছি", banglish: "nicher duto jog korechi" },
      "adding_denominators",
    ],
    [
      "alg_3",
      "5y-7",
      {
        en: "I did not change the sign inside",
        bn: "ভেতরের চিহ্ন বদলাইনি",
        banglish: "bracket khulle sign change kori ni",
      },
      "sign_distribution",
    ],
    [
      "quad_3",
      "-7",
      { en: "there is only one root", bn: "একটাই মূল হয়", banglish: "ektai root hoy" },
      "quadratic_missing_root",
    ],
    [
      "trig_2",
      "2",
      { en: "I mixed up sin and cos", bn: "sin আর cos গুলিয়ে ফেলেছি", banglish: "sin cos guliye felechi" },
      "trig_ratio_swap",
    ],
    [
      "iden_2",
      "x^2+10",
      { en: "I forgot the 2ab term", bn: "2ab বাদ দিয়েছি", banglish: "2ab bhule gechi" },
      "bracket_expansion_power",
    ],
  ];
  for (const [qid, answer, reasons, expected] of cases) {
    for (const lang of ["en", "bn", "banglish"] as const) {
      const g = tutor.gradeAttempt(qid, answer, reasons[lang])!;
      assert.equal(g.correct, false, `${qid}/${lang} wrong`);
      assert.equal(g.misconception, expected, `${qid}/${lang} misconception`);
      assert.equal(g.diagnosis.source, "reasoning_keyword", `${qid}/${lang} via keyword: ${reasons[lang]}`);
      assert.equal(g.diagnosis.language, lang, `${qid}/${lang} language detected`);
    }
  }
  // Banglish spelling folding and spacing tolerance
  assert.equal(tutor.gradeAttempt("frac_1", "2/6", "HOR JOG korechi!")!.diagnosis.language, "banglish");
  assert.equal(tutor.gradeAttempt("quad_1", "-5", "shudhu positive nibo")!.diagnosis.source, "reasoning_keyword");
  // equivalent answer spellings grade correct
  for (const [qid, a] of [
    ["quad_1", "x = 5 or x = -5"],
    ["quad_1", "±5"],
    ["quad_1", "৫ ও -৫"],
    ["alg_1", "4 + 3x"],
    ["iden_1", "b² + a² - 2ab"],
    ["iden_3", "25 - 20y + 4y^2"],
    ["trig_3", "root 3/2"],
    ["frac_1", "৫/৬"],
  ] as const) {
    assert.equal(tutor.gradeAttempt(qid, a, "")!.correct, true, `${qid} accepts "${a}"`);
  }
});

// ---------------------------------------------------------------------------
await test("2. Memory OFF vs ON: OFF has no <memory>/evidence; ON targets with an evidence card (daysAgo)", async () => {
  const store = await freshStore();
  await tutor.submitAttempt(
    {
      studentId: "arjun",
      questionId: "frac_1",
      studentAnswer: "2/5",
      reasoning: "I added the numerators 1+1=2 and the denominators 2+3=5.",
      sessionDate: "2026-12-10",
    },
    store
  );

  const off = await tutor.openTutorSession(
    { studentId: "arjun", topic: "auto", sessionDate: "2026-12-13", memoryEnabled: false },
    store
  );
  assert.equal(off.memoryEnabled, false);
  assert.equal(off.targetedMisconceptionId, null);
  assert.equal(off.evidenceCard, null);
  assert.equal(off.memoryPromptPreview.studentBriefing, null);
  assert.doesNotMatch(off.memoryPromptPreview.systemPrompt, /<memory/);
  assert.doesNotMatch(off.tutorGreeting, /2\/5|denominator|Arjun/i, "generic, stateless greeting");

  const on = await tutor.openTutorSession({ studentId: "arjun", topic: "auto", sessionDate: "2026-12-13" }, store);
  assert.equal(on.memoryEnabled, true);
  assert.match(on.memoryPromptPreview.systemPrompt, /<memory>/);
  assert.equal(on.targetedMisconceptionId, "adding_denominators");
  assert.equal(on.question.misconceptionId, "adding_denominators");
  assert.notEqual(on.question.id, "frac_1", "follow-up uses new numbers");
  const card = on.evidenceCard!;
  assert.ok(card);
  assert.equal(card.misconceptionId, "adding_denominators");
  assert.equal(card.firstSeenDate, "2026-12-10");
  assert.equal(card.daysAgo, 3);
  assert.deepEqual(card.daysAgoText, { en: "3 days ago", bn: "৩ দিন আগে" });
  assert.equal(card.lastAnswer, "2/5");
  assert.match(card.lastReasoning, /denominators 2\+3=5/);
  assert.equal(card.streak, 0);
  assert.equal(card.required, 2);
  assert.ok(card.titleEn && card.titleBn);
  assert.match(on.tutorGreeting, /3 days ago/);

  // Memory OFF submit: graded, but nothing persisted
  const before = store.getStudent("arjun")!.attempts.length;
  const offSubmit = await tutor.submitAttempt(
    {
      studentId: "arjun",
      questionId: "frac_2",
      studentAnswer: "2/10",
      reasoning: "hor jog",
      sessionDate: "2026-12-13",
      memoryEnabled: false,
    },
    store
  );
  assert.equal(offSubmit.saved, false);
  assert.equal(offSubmit.attempt.correct, false);
  assert.doesNotMatch(offSubmit.memoryPromptPreview.systemPrompt, /<memory/);
  assert.equal(store.getStudent("arjun")!.attempts.length, before, "memory-off attempt not stored");
  await store.stop();
});

// ---------------------------------------------------------------------------
await test("3. streak reset: wrong -> right (1) -> wrong (0, active) -> right -> right = mastered", async () => {
  const store = await freshStore();
  const submit = (questionId: string, studentAnswer: string, day: string) =>
    tutor.submitAttempt(
      { studentId: "priya", questionId, studentAnswer, reasoning: "", sessionDate: `2026-12-${day}` },
      store
    );
  const tag = "sign_distribution";
  const m = () => store.getStudent("priya")!.misconceptions[tag]!;

  let r = await submit("alg_1", "3x - 4", "10");
  assert.equal(r.masteryAction, "flagged");
  assert.deepEqual([m().status, m().streak], ["active", 0]);

  r = await submit("alg_2", "4a + 5", "11");
  assert.equal(r.masteryAction, "progress");
  assert.deepEqual([m().status, m().streak], ["active", 1]);

  r = await submit("alg_3", "5y - 6", "12");
  assert.equal(r.masteryAction, "flagged");
  assert.deepEqual([m().status, m().streak], ["active", 0], "wrong answer resets the streak");

  r = await submit("alg_1", "3x + 4", "13");
  assert.deepEqual([m().status, m().streak], ["active", 1]);

  r = await submit("alg_2", "4a + 5", "14");
  assert.equal(r.masteryAction, "retired_mastered");
  assert.equal(m().status, "mastered");
  await store.stop();
});

// ---------------------------------------------------------------------------
await test("4. retired misconception stays retired: never the targeted misconception again", async () => {
  const store = await freshStore();
  const go = (questionId: string, studentAnswer: string, sessionDate: string) =>
    tutor.submitAttempt({ studentId: "rohan", questionId, studentAnswer, reasoning: "", sessionDate }, store);

  await go("iden_1", "a² - b²", "2026-12-01"); // bracket_expansion_power active
  await go("frac_1", "2/5", "2026-12-02"); // adding_denominators active
  await go("iden_2", "x² + 6x + 9", "2026-12-03");
  await go("iden_3", "4y² - 20y + 25", "2026-12-04"); // bracket mastered
  assert.equal(store.getStudent("rohan")!.misconceptions.bracket_expansion_power!.status, "mastered");

  for (const topic of ["auto", "Algebraic Identities", "Fractions"]) {
    for (const sessionDate of ["2026-12-05", "2026-12-09", "2027-01-15"]) {
      const s = await tutor.openTutorSession({ studentId: "rohan", topic, sessionDate }, store);
      assert.notEqual(s.targetedMisconceptionId, "bracket_expansion_power", `${topic} @ ${sessionDate}`);
      assert.notEqual(s.evidenceCard?.misconceptionId, "bracket_expansion_power");
      if (topic === "auto") assert.equal(s.targetedMisconceptionId, "adding_denominators");
    }
  }
  // once everything is mastered, nothing is targeted at all
  await go("frac_2", "5/12", "2026-12-06");
  await go("frac_3", "13/15", "2026-12-07");
  const done = await tutor.openTutorSession({ studentId: "rohan", topic: "auto", sessionDate: "2026-12-08" }, store);
  assert.equal(done.targetedMisconceptionId, null);
  assert.equal(done.evidenceCard, null);
  assert.equal(tutor.buildEvidenceCard(store.getStudent("rohan")!, "bracket_expansion_power", "2026-12-08"), null);
  await store.stop();
});

// ---------------------------------------------------------------------------
await test("5. /api/tutor/ask: no personal leak with empty memory, general maths answered, nothing written", async () => {
  const store = await freshStore();
  // local history exists, but Geniffy memory is empty: Ask must not read the local store
  await tutor.submitAttempt(
    {
      studentId: "ananya",
      questionId: "trig_1",
      studentAnswer: "√3/2",
      reasoning: "Secret-ish note: I thought sin 30 is root 3 by 2",
      sessionDate: "2026-12-11",
    },
    store
  );
  await store.flush();
  const fileBefore = readFileSync(store.file, "utf8");
  const statsBefore = JSON.stringify(store.stats());

  const server = createApp(store).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId: "ananya" }),
    });
    const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0]!;
    const ask = async (question: string, extra: Record<string, unknown> = {}) => {
      const r = await fetch(`${base}/api/tutor/ask`, {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ question, ...extra }),
      });
      return { status: r.status, body: (await r.json()) as Record<string, any> };
    };

    const personal = await ask("What mistake did I make last time?");
    assert.equal(personal.status, 200);
    assert.match(personal.body.answer, /don't know/i);
    assert.doesNotMatch(personal.body.answer, /root 3|sin 30|Secret-ish|√3/i, "no personal leak");
    assert.equal(personal.body.saved, false);
    assert.equal(personal.body.usedMemory, false);
    assert.match(personal.body.systemPrompt, /Answer general maths questions normally; say you don't know only for personal facts/);
    assert.match(personal.body.systemPrompt, /<memory>/);

    const general = await ask("Why is (a+b)^2 not a^2 + b^2?");
    assert.equal(general.status, 200);
    assert.match(general.body.answer, /2ab/);

    const bn = await ask("আমার আগের ভুল কী ছিল?", { language: "bn" });
    assert.match(bn.body.answer, /জানি না/);

    const off = await ask("What is an LCM in fractions?", { memoryEnabled: false });
    assert.doesNotMatch(off.body.systemPrompt, /<memory/);
    assert.match(off.body.answer, /LCM/);

    assert.equal((await ask("   ")).status, 400);
    const anon = await fetch(`${base}/api/tutor/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: "hi" }),
    });
    assert.equal(anon.status, 401);
  } finally {
    server.close();
  }
  await store.flush();
  assert.equal(JSON.stringify(store.stats()), statsBefore, "store stats unchanged");
  assert.equal(readFileSync(store.file, "utf8"), fileBefore, "cohort_state.json byte-identical");
  assert.equal(store.getStudent("ananya")!.attempts.length, 1);
  await store.stop();
});

rmSync(tmpRoot, { recursive: true, force: true });
console.log(failed ? `\n${failed} test(s) failed` : "\nAll Part 2 tests passed");
process.exit(failed ? 1 : 0);
