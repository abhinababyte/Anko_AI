/**
 * The learning journey of one student, derived on read from what really happened: their attempts and
 * the teacher's reopen observations, replayed in time order with the store's own mastery rules.
 * Nothing here is stored, so data/cohort_state.json needs no migration and the numbers can't go stale.
 */
import type { Confidence } from "./curriculum/types.js";
import { applyMastery, reopenMastery, touchMastery, type Attempt, type StudentState } from "./store.js";

export type ConfidenceFlag = "confident_blind_spot" | "fragile_solve";

/** Felt sure but wrong = blind spot; right but not sure = fragile. No confidence given = no flag. */
export function confidenceFlagOf(a: { correct: boolean; confidence?: Confidence }): ConfidenceFlag | null {
  if (!a.correct && a.confidence === "sure") return "confident_blind_spot";
  if (a.correct && a.confidence === "unsure") return "fragile_solve";
  return null;
}

export type JourneyBadge =
  | "trap_logged"
  | "relapsed"
  | "reopened"
  | "progress"
  | "mastered"
  | "solved"
  | ConfidenceFlag;

export interface JourneyEvent {
  id: string;
  at: string;
  misconceptionId: string | null;
  /** what happened, main one first (a relapse can also be a confident blind spot) */
  badges: JourneyBadge[];
  /** mastery streak right after this event */
  streak: number;
  required: number;
  questionId?: string;
  /** the student's literal words */
  answer?: string;
  reasoning?: string;
  confidence?: Confidence;
  /** teacher's note on a reopen */
  note?: string;
  sourceId?: string;
}

export interface ConfidenceStats {
  confidentBlindSpots: number;
  fragileSolves: number;
  /** times the trap came back: missed after progress or mastery, or reopened by a teacher */
  relapseCount: number;
  lastConfidence: Confidence | null;
}

export const emptyConfidenceStats = (): ConfidenceStats => ({
  confidentBlindSpots: 0,
  fragileSolves: 0,
  relapseCount: 0,
  lastConfidence: null,
});

/** Chronological events (oldest first) plus per-misconception counts, from one replay. */
export function buildJourney(student: Pick<StudentState, "id" | "attempts" | "observations">): {
  events: JourneyEvent[];
  stats: Record<string, ConfidenceStats>;
} {
  const replay: StudentState = { id: student.id, attempts: [], misconceptions: {} };
  const events: JourneyEvent[] = [];
  const stats: Record<string, ConfidenceStats> = {};
  const statsOf = (tag: string) => (stats[tag] ??= emptyConfidenceStats());

  const addAttempt = (a: Attempt) => {
    const tag = a.correct ? a.targetMisconception : (a.misconception ?? a.targetMisconception);
    const flag = confidenceFlagOf(a);
    const badges: JourneyBadge[] = [];

    if (a.correct) {
      const wasActive = tag ? replay.misconceptions[tag]?.status === "active" : false;
      const mastered = applyMastery(replay, a);
      badges.push(mastered ? "mastered" : wasActive ? "progress" : "solved");
      if (flag) badges.push(flag);
    } else {
      // a trap that had moved forward (streak or mastered) and is missed again has relapsed
      const relapsed = [...new Set([a.misconception, a.targetMisconception])].filter((t): t is string => {
        const m = t ? replay.misconceptions[t] : undefined;
        return !!m && (m.status === "mastered" || m.streak > 0);
      });
      applyMastery(replay, a);
      for (const t of relapsed) statsOf(t).relapseCount += 1;
      if (relapsed.length) badges.push("relapsed");
      if (flag) badges.push(flag);
      if (!badges.length) badges.push("trap_logged");
    }

    if (tag) {
      const s = statsOf(tag);
      if (flag === "confident_blind_spot") s.confidentBlindSpots += 1;
      if (flag === "fragile_solve") s.fragileSolves += 1;
      if (a.confidence) s.lastConfidence = a.confidence;
    }
    const m = tag ? replay.misconceptions[tag] : undefined;
    events.push({
      id: a.id,
      at: a.createdAt,
      misconceptionId: tag,
      badges,
      streak: m?.streak ?? 0,
      required: m?.required ?? 0,
      questionId: a.questionId,
      answer: a.answer,
      reasoning: a.reasoning,
      confidence: a.confidence,
      sourceId: a.geniffySourceId,
    });
  };

  const steps = [
    ...student.attempts.map((a) => ({ at: a.createdAt, order: 0, run: () => addAttempt(a) })),
    ...(student.observations ?? []).map((o) => ({
      at: o.createdAt,
      order: 1,
      run: () => {
        const m = touchMastery(replay, o.misconceptionId, o.createdAt);
        reopenMastery(m, o.createdAt);
        // opening a trap the student never had is not a relapse
        if (o.previousStatus !== "none") statsOf(o.misconceptionId).relapseCount += 1;
        events.push({
          id: o.id,
          at: o.createdAt,
          misconceptionId: o.misconceptionId,
          badges: ["reopened"],
          streak: 0,
          required: m.required,
          note: o.note || undefined,
          sourceId: o.geniffySourceId,
        });
      },
    })),
  ].sort((x, y) => x.at.localeCompare(y.at) || x.order - y.order);
  for (const s of steps) s.run();

  return { events, stats };
}
