/**
 * How much of a mastered trap is probably still remembered on a given day: an Ebbinghaus-style estimate,
 * score = e^(-days / stability). It is computed by this app, on read, from real solve dates, self-rated
 * confidence and relapses. Nothing here is stored, and Geniffy itself has no expiry or decay.
 */
export type RetentionTier = "strong" | "fading" | "at_risk";

export interface RetentionInfo {
  /** 0.05 to 1 */
  score: number;
  /** score as a whole percentage */
  percent: number;
  tier: RetentionTier;
  /** days until the estimate has fallen to about 37% */
  stabilityDays: number;
  /** whole days since the trap was last solved correctly */
  daysElapsed: number;
  /** a solve that earned the mastery was marked "Not sure" */
  fragile: boolean;
}

const CONFIDENT_STABILITY_DAYS = 21;
const FRAGILE_STABILITY_DAYS = 6;
const MIN_SCORE = 0.05;

/** Midnight UTC of a real YYYY-MM-DD date; null for anything else, "2026-02-31" included. */
function dayOf(date: string | null | undefined): number | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== date ? null : ms;
}

/** null when either date is missing or invalid: no estimate is better than an invented one. */
export function computeRetention(input: {
  /** YYYY-MM-DD of the last correct solve */
  lastDate: string | null | undefined;
  /** YYYY-MM-DD the student is practising on */
  sessionDate: string;
  fragile: boolean;
  /** times the trap came back: each one divides the stability further */
  relapseCount: number;
}): RetentionInfo | null {
  const from = dayOf(input.lastDate);
  const to = dayOf(input.sessionDate);
  if (from === null || to === null) return null;
  const daysElapsed = Math.max(0, Math.round((to - from) / 86_400_000));
  const base = input.fragile ? FRAGILE_STABILITY_DAYS : CONFIDENT_STABILITY_DAYS;
  const stabilityDays = Math.max(1, base / (1 + Math.max(0, input.relapseCount)));
  const score = Math.min(1, Math.max(MIN_SCORE, Math.exp(-daysElapsed / stabilityDays)));
  return {
    score,
    percent: Math.round(score * 100),
    tier: score >= 0.7 ? "strong" : score >= 0.4 ? "fading" : "at_risk",
    stabilityDays: Math.round(stabilityDays * 10) / 10,
    daysElapsed,
    fragile: input.fragile,
  };
}
