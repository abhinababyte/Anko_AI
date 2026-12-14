/**
 * Seed the synthetic cohort (TEST DATA ONLY) into real Geniffy spaces + the local cache.
 *
 *   bun run seed            # idempotent: skips anything already in Geniffy
 *   bun run seed --reset    # also overwrite local records for cohort students
 *
 * - Each historical attempt -> remember() in student_<id> with
 *   externalId "attempt:seed-<id>-<n>", its real past saidAt and the same labels
 *   the live app writes (kind, attempt_id, question_id, topic, correct, targets, misconception).
 * - Each pre-mastered misconception -> a "mastery_note" source, and its wrong attempts are
 *   queued as correction_pending so the server's reconciler runs memories.correct().
 * - data/madhyamik_math_syllabus.md -> batch_madhyamik_2026 once (idempotent add_batch_file).
 * - 2 students at a time, a short pause between writes, retries on rate limits.
 * - Without GENIFFY_API_KEY: seeds the local cache only (attempts left pending_write, so the
 *   reconciler delivers them once a key is configured) and exits 0.
 */
import "dotenv/config";
import { createInitialStudents, STUDENT_PROFILES } from "./data.js";
import {
  BATCH_SPACE_ID,
  buildAttemptMessage,
  find_source_by_external_id,
  is_geniffy_configured,
  isRetryable,
  remember,
  type RememberOpts,
  type SourceRecord,
} from "./memory.js";
import { CohortStore, getStore, mapLimit, masteryNote, type StudentState } from "./store.js";
import { todayIst, toStudentState, uploadDefaultSyllabusToBatch } from "./tutor.js";

const STUDENT_CONCURRENCY = 2;
const PAUSE_MS = 250;
const MAX_TRIES = 3;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface StudentReport {
  studentId: string;
  created: number;
  skipped: number;
  notes: number;
  errors: string[];
}

/** remember() unless a source with this externalId already exists; retries transient failures. */
async function rememberOnce(
  studentId: string,
  message: string,
  opts: RememberOpts
): Promise<{ source: SourceRecord; created: boolean }> {
  const existing = await find_source_by_external_id(studentId, opts.externalId);
  if (existing && existing.status !== "failed") return { source: existing, created: false };
  for (let attempt = 1; ; attempt++) {
    try {
      const source = await remember(studentId, message, opts);
      await sleep(PAUSE_MS);
      return { source, created: true };
    } catch (err) {
      if (attempt >= MAX_TRIES || !isRetryable(err)) throw err;
      await sleep(1500 * attempt);
    }
  }
}

async function seedStudentToGeniffy(state: StudentState): Promise<StudentReport> {
  const report: StudentReport = { studentId: state.id, created: 0, skipped: 0, notes: 0, errors: [] };

  for (const a of state.attempts) {
    try {
      const { source, created } = await rememberOnce(state.id, buildAttemptMessage(a), {
        externalId: `attempt:${a.id}`,
        saidAt: a.createdAt,
        title: `Attempt on ${a.questionId}`,
        labels: {
          kind: "attempt",
          attempt_id: a.id,
          question_id: a.questionId,
          topic: a.topic,
          correct: a.correct,
          targets: a.targetMisconception ?? "none",
          misconception: a.misconception ?? "none",
        },
      });
      a.geniffySourceId = source.id;
      a.memoryStatus = "reading"; // the server's reconciler resolves memory ids
      if (created) report.created++;
      else report.skipped++;
    } catch (err) {
      a.memoryStatus = "pending_write"; // reconciler retries later
      report.errors.push(`${a.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  for (const m of Object.values(state.misconceptions)) {
    if (m.status !== "mastered") continue;
    const lastWrong = [...state.attempts].reverse().find((a) => a.misconception === m.tag && !a.correct);
    try {
      const { source, created } = await rememberOnce(state.id, masteryNote(m.tag, m, lastWrong?.questionId), {
        externalId: `mastery:${m.tag}:${m.masteredAt ?? "unknown"}`,
        saidAt: m.masteredAt,
        title: `Mastered ${m.tag}`,
        labels: { kind: "mastery_note", misconception: m.tag, mastered_at: m.masteredAt ?? "" },
      });
      m.fallbackNoteSourceId = source.id;
      if (created) report.notes++;
    } catch (err) {
      report.errors.push(`mastery_note ${m.tag}: ${err instanceof Error ? err.message : String(err)}`);
    }
    // the wrong attempts behind a mastered trap get corrected by the reconciler
    for (const a of state.attempts) {
      if (a.misconception === m.tag && !a.correct && a.geniffySourceId) {
        a.memoryStatus = "correction_pending";
        a.correctionRequestedAt = new Date().toISOString();
      }
    }
  }
  return report;
}

/** Keep live local work: only seed attempts are patched on students that already exist locally. */
function mergeIntoLocal(local: StudentState, seeded: StudentState): StudentState {
  const byId = new Map(seeded.attempts.map((a) => [a.id, a]));
  return {
    ...local,
    attempts: local.attempts.map((a) => {
      const s = byId.get(a.id);
      return s && s.geniffySourceId && !a.geniffySourceId
        ? { ...a, geniffySourceId: s.geniffySourceId, memoryStatus: s.memoryStatus, correctionRequestedAt: s.correctionRequestedAt }
        : a;
    }),
  };
}

export async function runSeed(opts: { reset?: boolean; store?: CohortStore } = {}) {
  const store = opts.store ?? getStore();
  await store.load();
  const live = is_geniffy_configured();
  const cohort = createInitialStudents(todayIst()); // history dated 1–10 days before today
  const states = Object.fromEntries(
    Object.entries(cohort).map(([id, r]) => [id, toStudentState(r, { memoryStatus: "pending_write" })])
  );

  const reports: StudentReport[] = [];
  let syllabus: Awaited<ReturnType<typeof uploadDefaultSyllabusToBatch>> | null = null;

  if (!live) {
    console.warn("[seed] GENIFFY_API_KEY is not set — seeding the LOCAL cache only (data/cohort_state.json).");
    console.warn("[seed] Attempts stay 'pending_write'; set the key and run `bun run seed` again to push them.");
  } else {
    console.log(`[seed] syllabus -> ${BATCH_SPACE_ID}`);
    syllabus = await uploadDefaultSyllabusToBatch();
    console.log(`[seed]   ${syllabus.reused ? "reused existing" : "uploaded new"} source ${syllabus.source?.id ?? "?"}`);

    const ids = Object.keys(states);
    reports.push(
      ...(await mapLimit(ids, STUDENT_CONCURRENCY, async (id) => {
        const r = await seedStudentToGeniffy(states[id]!);
        console.log(
          `[seed] student_${id.padEnd(8)} +${r.created} new, ${r.skipped} already there, ${r.notes} mastery notes` +
            (r.errors.length ? `, ${r.errors.length} errors` : "")
        );
        return r;
      }))
    );
  }

  // local cache
  const toWrite: Record<string, StudentState> = {};
  for (const [id, seeded] of Object.entries(states)) {
    const local = store.getStudent(id);
    toWrite[id] = !local || opts.reset ? seeded : mergeIntoLocal(local, seeded);
  }
  await store.upsertStudents(toWrite, { overwrite: true });
  await store.flush();

  const created = reports.reduce((n, r) => n + r.created, 0);
  const skipped = reports.reduce((n, r) => n + r.skipped, 0);
  const errors = reports.flatMap((r) => r.errors.map((e) => `${r.studentId}: ${e}`));
  console.log(
    `[seed] done: ${Object.keys(STUDENT_PROFILES).length} students, ${created} attempts written, ${skipped} skipped` +
      `, local cache ${store.file}`
  );
  for (const e of errors) console.error(`[seed] error ${e}`);
  return { live, syllabus, reports, errors };
}

if (import.meta.main) {
  runSeed({ reset: process.argv.includes("--reset") })
    .then((r) => process.exit(r.errors.length ? 1 : 0))
    .catch((err) => {
      console.error("[seed] failed:", err);
      process.exit(1);
    });
}
