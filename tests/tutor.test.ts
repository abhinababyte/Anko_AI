/**
 * Tutor tests: the V2 multi-exam curriculum, deterministic grading (EN / বাংলা / Banglish,
 * written + MCQ), Memory OFF vs ON, evidence card, streak reset, retired misconceptions,
 * read-only Ask, and (exam, subject, chapter)-scoped sessions, prompts and routes.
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

console.log("অঙ্ক AI tutor tests");

// ---------------------------------------------------------------------------
await test("0. curriculum: 25 traps x 3 variants over 20 exam-subject pairs, 143 chapters, 42 MCQ + 33 written", () => {
  const ids = Object.keys(data.MISCONCEPTIONS).sort();
  assert.equal(ids.length, 25);
  for (const legacy of ["adding_denominators", "bracket_expansion_power", "quadratic_missing_root", "sign_distribution", "trig_ratio_swap"]) {
    assert.ok(ids.includes(legacy), `legacy trap ${legacy} kept`);
  }
  assert.equal(data.QUESTION_BANK.length, 75);
  assert.equal(new Set(data.QUESTION_BANK.map((q) => q.id)).size, 75, "unique question ids");
  assert.equal(data.QUESTION_BANK.filter((q) => q.questionFormat === "mcq").length, 42);
  assert.equal(data.QUESTION_BANK.filter((q) => q.questionFormat === "written").length, 33);
  for (const legacyQ of ["frac", "alg", "quad", "trig", "iden"].flatMap((p) => [1, 2, 3].map((n) => `${p}_${n}`))) {
    assert.ok(data.findQuestion(legacyQ), `legacy question ${legacyQ} kept`);
  }
  assert.equal(tutor.gradeAttempt("frac_1", "5/6", "")!.correct, true);
  assert.equal(tutor.gradeAttempt("frac_1", "2/5", "")!.diagnosis.source, "trap_answer");

  // exam -> subject matrix: 20 pairs, each with chapters, >= 1 trap and >= 3 questions
  const pairs = data.examSubjectPairs();
  assert.equal(pairs.length, 20);
  assert.deepEqual(data.EXAM_SUBJECTS.hs.includes("history" as never), false, "HS has no History");
  assert.deepEqual([...data.EXAM_SUBJECTS.wbjee], ["mathematics", "physics", "chemistry"]);
  assert.deepEqual([...data.EXAM_SUBJECTS.neet].sort(), ["biology", "chemistry", "physics"]);
  for (const { examId, subjectId } of pairs) {
    assert.ok(data.chaptersFor(examId, subjectId).length >= 1, `${examId}/${subjectId} chapters`);
    assert.ok(data.misconceptionsFor(examId, subjectId).length >= 1, `${examId}/${subjectId} has a trap`);
    assert.ok(data.questionsForSubject(examId, subjectId).length >= 3, `${examId}/${subjectId} has questions`);
  }
  // 143 chapters, each inside a valid pair; every trap / question points at a chapter of its own pair
  assert.equal(data.CHAPTERS.length, 143);
  assert.equal(new Set(data.CHAPTERS.map((c) => c.id)).size, 143, "unique chapter ids");
  for (const c of data.CHAPTERS) assert.ok(data.examHasSubject(c.examId, c.subjectId), `chapter ${c.id} pair`);
  for (const m of Object.values(data.MISCONCEPTIONS)) {
    const ch = data.findChapter(m.chapterId)!;
    assert.ok(ch && ch.examId === m.examId && ch.subjectId === m.subjectId, `${m.id} chapter`);
    assert.equal(m.chapterTitleEn, ch.titleEn);
  }

  for (const id of ids) {
    const variants = data.questionsFor(id);
    assert.equal(variants.length, 3, `${id} has 3 variants`);
    assert.equal(new Set(variants.map((q) => q.promptEn)).size, 3, `${id} variants are distinct`);
  }
  for (const q of data.QUESTION_BANK) {
    const def = data.MISCONCEPTIONS[q.misconceptionId]!;
    assert.deepEqual([q.examId, q.subjectId], [def.examId, def.subjectId], `${q.id} matches its trap's pair`);
    assert.ok(data.findChapter(q.chapterId)?.subjectId === q.subjectId, `${q.id} chapter`);
    assert.ok(q.examSourceBadge, `${q.id} badge`);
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
    if (q.questionFormat === "mcq") {
      // MCQ: the correct option's letter AND value are accepted; every other option is wrong
      assert.deepEqual(q.options!.map((o) => o.label), ["A", "B", "C", "D"], `${q.id} options A-D`);
      const right = q.options!.filter((o) => tutor.gradeAttempt(q.id, o.label, "")!.correct);
      assert.equal(right.length, 1, `${q.id} exactly one correct letter`);
      assert.equal(tutor.gradeAttempt(q.id, right[0]!.value, "")!.correct, true, `${q.id} correct value`);
      for (const o of q.options!) {
        if (o !== right[0]) assert.equal(tutor.gradeAttempt(q.id, o.label, "")!.correct, false, `${q.id} ${o.label} wrong`);
      }
    } else {
      assert.equal(q.options, undefined, `${q.id} written has no options`);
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

// ---------------------------------------------------------------------------
await test("6. non-maths subjects + MCQ option normalisation: grading is deterministic in every subject", () => {
  const subjects = [
    "physical_science",
    "life_science",
    "physics",
    "chemistry",
    "biology",
    "computer_science",
    "bengali",
    "english",
    "history",
    "geography",
  ] as const;
  for (const subjectId of subjects) {
    const qs = data.QUESTION_BANK.filter((q) => q.subjectId === subjectId);
    assert.ok(qs.length >= 3, `${subjectId} has questions`);
    for (const q of qs) {
      assert.equal(tutor.gradeAttempt(q.id, q.canonicalAnswer, "")!.correct, true, `${q.id} canonical`);
      const trap = tutor.gradeAttempt(q.id, q.commonTrapAnswers[0]!, q.reasoningChips.en[0]!)!;
      assert.equal(trap.correct, false);
      assert.equal(trap.misconception, q.misconceptionId, `${q.id} trap -> its misconception`);
    }
  }

  // reasoning chips, every question and language: the mistaken chip [0] is diagnosed from the
  // reasoning alone, and the correct-method chip [1] never reads as the trap
  for (const q of data.QUESTION_BANK) {
    for (const lang of ["en", "bn", "banglish"] as const) {
      const g = tutor.gradeAttempt(q.id, "zz-not-an-option", q.reasoningChips[lang][0]!)!;
      assert.equal(g.diagnosis.source, "reasoning_keyword", `${q.id}/${lang} mistaken chip diagnosed: ${q.reasoningChips[lang][0]}`);
      assert.equal(g.diagnosis.language !== null, true);
      assert.equal(
        tutor.matchReasoningKeyword(q.misconceptionId, q.reasoningChips[lang][1]!),
        null,
        `${q.id}/${lang} correct chip must not match a trap keyword: ${q.reasoningChips[lang][1]}`
      );
      assert.equal(tutor.gradeAttempt(q.id, q.canonicalAnswer, q.reasoningChips[lang][1]!)!.correct, true);
    }
  }
  // every seeded wrong attempt's own words name its misconception
  for (const s of Object.values(data.createInitialStudents())) {
    for (const a of s.attempts) {
      if (!a.correct) assert.ok(tutor.matchReasoningKeyword(a.diagnosedMisconceptionId!, a.reasoning), `${a.id}: ${a.reasoning}`);
    }
  }

  // MCQ option formats: "(c)", "c)", "C", "option c", "Option C.", "[c]", "(c) <option text>", "(গ)"
  for (const q of data.QUESTION_BANK.filter((x) => x.questionFormat === "mcq")) {
    const right = q.options!.find((o) => tutor.gradeAttempt(q.id, o.label, "")!.correct)!;
    const l = right.label.toLowerCase();
    const bnLetter = { a: "ক", b: "খ", c: "গ", d: "ঘ" }[l]!;
    for (const typed of [`(${l})`, `${l})`, right.label, `option ${l}`, `Option ${right.label}.`, `[${l}]`, `(${l}) ${right.value}`, `(${bnLetter})`]) {
      assert.equal(tutor.gradeAttempt(q.id, typed, "")!.correct, true, `${q.id} accepts "${typed}"`);
    }
    const wrong = q.options!.find((o) => o !== right)!;
    assert.equal(tutor.gradeAttempt(q.id, `(${wrong.label.toLowerCase()})`, "")!.correct, false, `${q.id} rejects (${wrong.label})`);
    assert.equal(tutor.gradeAttempt(q.id, `(${l}) ${wrong.value}`, "")!.correct, false, `${q.id}: letter + another option's text is not that letter`);
  }
  // written answers are never reinterpreted as option letters
  assert.equal(tutor.normalizeMcqChoice("(c)", data.findQuestion("frac_1")!), "(c)");
  assert.equal(tutor.gradeAttempt("quad_1", "(5)", "")!.correct, false);
});

// ---------------------------------------------------------------------------
await test("7. scoped sessions: openTutorSession({ examId, subjectId, chapterId }), subject-aware prompts, scoped topicFor", async () => {
  const store = await freshStore();
  // NEET student, nothing in memory yet: a chosen chapter gives a fresh question from that chapter
  const s = await tutor.openTutorSession(
    { studentId: "subham", examId: "neet", subjectId: "chemistry", chapterId: "nc_basic", sessionDate: "2026-12-13" },
    store
  );
  assert.deepEqual([s.scope.examId, s.scope.subjectId, s.scope.chapterId], ["neet", "chemistry", "nc_basic"]);
  assert.equal(s.question.chapterId, "nc_basic");
  assert.equal(s.question.subjectId, "chemistry");
  assert.equal(s.targetedMisconceptionId, null);
  assert.equal(s.scope.chapters.length, data.chaptersFor("neet", "chemistry").length);
  assert.ok(s.scope.chapters.find((c) => c.id === "nc_basic")!.questionCount >= 3);
  assert.equal(s.student.examId, "neet");
  assert.deepEqual(Object.keys(s.student.subjectTrapCounts).sort(), ["biology", "chemistry", "physics"]);
  const prompt = s.memoryPromptPreview.systemPrompt;
  assert.match(prompt, /chemistry tutor for NEET · Chemistry/);
  assert.doesNotMatch(prompt, /maths tutor/i, "never calls itself a maths tutor in Chemistry");

  // a wrong answer makes the trap active; "auto" in that subject then targets it with an evidence card
  const wrong = await tutor.submitAttempt(
    { studentId: "subham", examId: "neet", questionId: "mole_2", studentAnswer: "zz", reasoning: "grams and moles are the same", sessionDate: "2026-12-13" },
    store
  );
  assert.equal(wrong.attempt.correct, false);
  assert.deepEqual([wrong.attempt.examId, wrong.attempt.subjectId], ["neet", "chemistry"]);
  const auto = await tutor.openTutorSession({ studentId: "subham", subjectId: "chemistry", chapterId: "auto", sessionDate: "2026-12-14" }, store);
  assert.equal(auto.targetedMisconceptionId, "mole_mass_confusion");
  assert.ok(auto.evidenceCard);
  assert.equal(auto.student.subjectTrapCounts.chemistry.active, 1);
  assert.equal(auto.student.subjectTrapCounts.physics.active, 0);
  const tagged = auto.student.misconceptions.find((m) => m.misconceptionId === "mole_mass_confusion")!;
  assert.deepEqual([tagged.examId, tagged.subjectId, tagged.chapterId], ["neet", "chemistry", "nc_basic"]);
  // no subject given: the first subject of the exam with an active trap
  const dflt = await tutor.openTutorSession({ studentId: "subham", sessionDate: "2026-12-14" }, store);
  assert.equal(dflt.scope.subjectId, "chemistry");
  // Physics in the same exam never targets the Chemistry trap
  const phys = await tutor.openTutorSession({ studentId: "subham", subjectId: "physics", sessionDate: "2026-12-14" }, store);
  assert.equal(phys.targetedMisconceptionId, null);
  assert.equal(phys.question.subjectId, "physics");
  // Arjun's demo still opens on Madhyamik Mathematics
  const arjun = await tutor.openTutorSession({ studentId: "arjun", sessionDate: "2026-12-14" }, store);
  assert.deepEqual([arjun.scope.examId, arjun.scope.subjectId, arjun.scope.chapterId], ["madhyamik", "mathematics", "auto"]);

  // scope validation: another exam 403, subject / chapter outside the exam 400
  const scopeErr = async (p: Promise<unknown>, status: number, code: string) => {
    await assert.rejects(p, (err: unknown) => err instanceof tutor.ScopeError && err.status === status && err.code === code);
  };
  await scopeErr(tutor.openTutorSession({ studentId: "subham", examId: "madhyamik", sessionDate: "2026-12-14" }, store), 403, "forbidden_exam_scope");
  await scopeErr(tutor.openTutorSession({ studentId: "subham", subjectId: "history", sessionDate: "2026-12-14" }, store), 400, "invalid_exam_subject");
  await scopeErr(tutor.openTutorSession({ studentId: "subham", subjectId: "physics", chapterId: "nc_basic", sessionDate: "2026-12-14" }, store), 400, "invalid_chapter");
  await scopeErr(tutor.openTutorSession({ studentId: "subham", subjectId: "nope", sessionDate: "2026-12-14" }, store), 400, "invalid_subject");
  await scopeErr(
    tutor.submitAttempt({ studentId: "subham", questionId: "frac_1", studentAnswer: "5/6", reasoning: "", sessionDate: "2026-12-14" }, store),
    403,
    "forbidden_exam_scope"
  );

  // language guards in prompts: English / Bengali example sentences stay in their own language
  const english = await tutor.openTutorSession({ studentId: "ananya", subjectId: "english", sessionDate: "2026-12-14", language: "bn" }, store);
  assert.match(english.memoryPromptPreview.systemPrompt, /quote English example sentences, options and answers exactly as written in English/);
  assert.match(english.question.promptBn, /[A-Za-z]{4,}/, "English prompt keeps its English sentence in বাংলা UI");
  const bengali = await tutor.openTutorSession({ studentId: "priya", subjectId: "bengali", sessionDate: "2026-12-14", language: "en" }, store);
  assert.match(bengali.memoryPromptPreview.systemPrompt, /quote Bengali example sentences/);
  assert.match(bengali.question.promptEn, /[ঀ-৿]/, "Bengali prompt keeps its Bengali sentence in EN UI");

  // topicFor: the scope's subject is searched first, then everything
  const q = "Is rms the square root of the peak?";
  assert.equal(tutor.topicFor(q)?.id, "quadratic_missing_root", "unscoped: first match wins");
  assert.equal(tutor.topicFor(q, { examId: "wbjee", subjectId: "physics" })?.id, "rms_vs_peak", "scoped: WBJEE Physics first");
  assert.equal(tutor.topicFor("how many atoms in an fcc unit cell?", { examId: "neet", subjectId: "biology" })?.id, "unit_cell_sharing", "falls back across subjects");
  assert.equal(tutor.topicFor("What is a short cut?", { examId: "madhyamik", subjectId: "mathematics" }), undefined);

  // Ask in a non-maths subject: subject-aware prompt + deterministic answer from that subject
  const ask = await tutor.askTutor({ studentId: "tanisha", subjectId: "physics", question: "Is 230 V the peak value of AC?" });
  assert.match(ask.systemPrompt, /Answer general physics questions normally/);
  assert.doesNotMatch(ask.systemPrompt, /maths tutor/i);
  assert.match(ask.answer, /√2|325/);
  assert.deepEqual([ask.scope.examId, ask.scope.subjectId], ["wbjee", "physics"]);
  await store.stop();
});

// ---------------------------------------------------------------------------
await test("8. student routes: exam from the signed cookie, subject / chapter validated, cross-exam refused", async () => {
  const store = await freshStore();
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
    const subham = await login({ userId: "subham", exam: "neet" });
    assert.equal(subham.status, 200);
    assert.deepEqual([subham.body.exam, subham.body.subject], ["neet", null]);
    assert.equal((await login({ userId: "subham", exam: "madhyamik" })).status, 403, "a student cannot bind another exam");
    assert.equal((await login({ userId: "subham", exam: "cbse" })).body.error, "invalid_exam");
    const legacy = await login({ userId: "arjun" });
    assert.equal(legacy.body.exam, "madhyamik", "exam defaults to the student's own");

    const post = (path: string, body: unknown, cookie = subham.cookie) =>
      fetch(`${base}${path}`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });

    const open = await post("/api/tutor/open", { subjectId: "biology", chapterId: "nb_cell", sessionDate: "2026-12-14" });
    assert.equal(open.status, 200);
    const opened = (await open.json()) as any;
    assert.deepEqual([opened.scope.examId, opened.scope.subjectId, opened.question.chapterId], ["neet", "biology", "nb_cell"]);
    assert.equal((await post("/api/tutor/open", { subjectId: "history" })).status, 400);
    assert.equal((await post("/api/tutor/open", { subjectId: "biology", chapterId: "m_ratio" })).status, 400);
    // a body exam / student id is ignored: identity and exam come from the cookie
    const spoof = (await (await post("/api/tutor/open", { examId: "madhyamik", studentId: "arjun", subjectId: "physics" })).json()) as any;
    assert.deepEqual([spoof.student.id, spoof.scope.examId], ["subham", "neet"]);

    const attempt = await post("/api/tutor/attempt", { questionId: "frac_1", studentAnswer: "5/6", reasoning: "" });
    assert.equal(attempt.status, 403, "another exam's question is refused");
    assert.equal(((await attempt.json()) as any).error, "forbidden_exam_scope");
    const memAttempt = await post("/api/memory/attempt", { questionId: "frac_1", answer: "5/6" });
    assert.equal(memAttempt.status, 403);
    const ok = await post("/api/tutor/attempt", { questionId: "enz_1", studentAnswer: "(c)", reasoning: "" });
    assert.equal(ok.status, 200);

    const ask = await post("/api/tutor/ask", { question: "What is a mole?", subjectId: "chemistry", memoryEnabled: false });
    assert.equal(ask.status, 200);
    assert.match(((await ask.json()) as any).systemPrompt, /chemistry tutor for NEET · Chemistry/);
    assert.equal((await post("/api/tutor/ask", { question: "hi", subjectId: "geography" })).status, 400);

    const boot = (await (await fetch(`${base}/api/bootstrap`)).json()) as any;
    assert.equal(boot.chapters.length, 143);
    assert.deepEqual(Object.keys(boot.examSubjects).sort(), ["hs", "madhyamik", "neet", "wbjee"]);
    assert.equal(boot.teachers.length, 4);
    assert.ok(boot.exams.neet && boot.subjects.computer_science);
    const suggestions = Object.values(boot.askSuggestions as Record<string, Record<string, unknown[]>>).flatMap((m) => Object.values(m));
    assert.equal(suggestions.length, 20, "Ask suggestions for all 20 pairs");
    assert.ok(suggestions.every((list) => list.length === 3));
    assert.equal(boot.questions.length, 75);
    assert.equal(boot.students.find((s: any) => s.id === "subham").examId, "neet");
  } finally {
    server.close();
    await store.stop();
  }
});

rmSync(tmpRoot, { recursive: true, force: true });
console.log(failed ? `\n${failed} test(s) failed` : "\nAll tutor tests passed");
process.exit(failed ? 1 : 0);
