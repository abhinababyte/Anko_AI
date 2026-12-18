/**
 * Small builders that keep every curriculum entry consistent:
 *  - misconceptions get their chapter titles from the taxonomy (one source of truth);
 *  - MCQs accept the correct option's letter AND value, and list each trap option's
 *    letter and value as trap answers, so distractors map straight onto misconceptions.
 */
import { findChapter, type ExamId, type SubjectId } from "./taxonomy.js";
import type { MisconceptionDef, OptionLabel, QuestionItem, QuestionOption, ReasoningChips } from "./types.js";

type MisconceptionInput = Omit<MisconceptionDef, "chapterTitleEn" | "chapterTitleBn" | "masteryTarget"> & {
  masteryTarget?: number;
};

export function misconception(input: MisconceptionInput): MisconceptionDef {
  const ch = findChapter(input.chapterId);
  if (!ch) throw new Error(`misconception ${input.id}: unknown chapter ${input.chapterId}`);
  if (ch.examId !== input.examId || ch.subjectId !== input.subjectId) {
    throw new Error(`misconception ${input.id}: chapter ${ch.id} belongs to ${ch.examId}/${ch.subjectId}`);
  }
  return { masteryTarget: 2, ...input, chapterTitleEn: ch.titleEn, chapterTitleBn: ch.titleBn };
}

interface QuestionBase {
  id: string;
  misconception: MisconceptionDef;
  /** Defaults to the misconception's chapter. */
  chapterId?: string;
  promptEn: string;
  promptBn: string;
  hintEn: string;
  hintBn: string;
  reasoningChips: ReasoningChips;
  examSourceBadge: string;
}

function base(q: QuestionBase): Pick<
  QuestionItem,
  "id" | "topic" | "misconceptionId" | "promptEn" | "promptBn" | "hintEn" | "hintBn" | "reasoningChips" | "examId" | "subjectId" | "chapterId" | "examSourceBadge"
> {
  const m = q.misconception;
  return {
    id: q.id,
    topic: m.topic,
    misconceptionId: m.id,
    promptEn: q.promptEn,
    promptBn: q.promptBn,
    hintEn: q.hintEn,
    hintBn: q.hintBn,
    reasoningChips: q.reasoningChips,
    examId: m.examId,
    subjectId: m.subjectId,
    chapterId: q.chapterId ?? m.chapterId,
    examSourceBadge: q.examSourceBadge,
  };
}

/** A written / numeric answer question. The canonical answer is always accepted. */
export function written(
  q: QuestionBase & { canonicalAnswer: string; acceptedAnswers?: string[]; commonTrapAnswers: string[] }
): QuestionItem {
  const accepted = [q.canonicalAnswer, ...(q.acceptedAnswers ?? [])];
  return {
    ...base(q),
    questionFormat: "written",
    canonicalAnswer: q.canonicalAnswer,
    acceptedAnswers: [...new Set(accepted)],
    commonTrapAnswers: q.commonTrapAnswers,
  };
}

/** Option rows: [label, value, textEn, textBn] in A–D order. */
export type OptionRow = [label: OptionLabel, value: string, textEn: string, textBn: string];

/** A four-option MCQ. `correct` is the right label; `traps` are the labels a misconception leads to. */
export function mcq(
  q: QuestionBase & { options: OptionRow[]; correct: OptionLabel; traps: OptionLabel[]; alsoAccept?: string[] }
): QuestionItem {
  const options: QuestionOption[] = q.options.map(([label, value, textEn, textBn]) => ({ label, value, textEn, textBn }));
  const labels = options.map((o) => o.label).join("");
  if (labels !== "ABCD") throw new Error(`mcq ${q.id}: options must be A–D, got ${labels}`);
  const right = options.find((o) => o.label === q.correct)!;
  const traps = options.filter((o) => q.traps.includes(o.label));
  if (traps.some((t) => t.label === q.correct)) throw new Error(`mcq ${q.id}: a trap is the correct option`);
  return {
    ...base(q),
    questionFormat: "mcq",
    options,
    canonicalAnswer: right.value,
    acceptedAnswers: [...new Set([right.value, right.label.toLowerCase(), ...(q.alsoAccept ?? [])])],
    commonTrapAnswers: [...new Set(traps.flatMap((t) => [t.value, t.label.toLowerCase()]))],
  };
}

/** Convenience for building a misconception map. */
export function byId(defs: MisconceptionDef[]): Record<string, MisconceptionDef> {
  return Object.fromEntries(defs.map((d) => [d.id, d]));
}

export type { ExamId, SubjectId };
