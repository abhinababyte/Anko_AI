/** Assembles every exam module into one misconception map and one question bank. */
import { byId } from "./builders.js";
import { HS_MISCONCEPTIONS, HS_QUESTIONS } from "./hs.js";
import { MADHYAMIK_MISCONCEPTIONS, MADHYAMIK_QUESTIONS } from "./madhyamik.js";
import { NEET_MISCONCEPTIONS, NEET_QUESTIONS } from "./neet.js";
import type { ExamId, SubjectId } from "./taxonomy.js";
import type { MisconceptionDef, QuestionItem } from "./types.js";
import { WBJEE_MISCONCEPTIONS, WBJEE_QUESTIONS } from "./wbjee.js";

export const MISCONCEPTIONS: Record<string, MisconceptionDef> = byId([
  ...MADHYAMIK_MISCONCEPTIONS,
  ...HS_MISCONCEPTIONS,
  ...WBJEE_MISCONCEPTIONS,
  ...NEET_MISCONCEPTIONS,
]);

export const QUESTION_BANK: QuestionItem[] = [...MADHYAMIK_QUESTIONS, ...HS_QUESTIONS, ...WBJEE_QUESTIONS, ...NEET_QUESTIONS];

const QUESTION_INDEX = new Map(QUESTION_BANK.map((q) => [q.id, q]));

export function findQuestion(id: string): QuestionItem | undefined {
  return QUESTION_INDEX.get(id);
}

export function questionsFor(misconceptionId: string): QuestionItem[] {
  return QUESTION_BANK.filter((q) => q.misconceptionId === misconceptionId);
}

/** Misconceptions of one (exam, subject). */
export function misconceptionsFor(examId: ExamId, subjectId: SubjectId): MisconceptionDef[] {
  return Object.values(MISCONCEPTIONS).filter((m) => m.examId === examId && m.subjectId === subjectId);
}

/** Questions of one (exam, subject), optionally narrowed to a chapter. */
export function questionsForSubject(examId: ExamId, subjectId: SubjectId, chapterId?: string): QuestionItem[] {
  return QUESTION_BANK.filter(
    (q) => q.examId === examId && q.subjectId === subjectId && (!chapterId || q.chapterId === chapterId)
  );
}
