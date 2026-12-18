import type { Bootstrap, ChapterDef, ExamId, Lang, SubjectId } from "./types";

/** Display helpers over the curriculum metadata that /api/bootstrap sends. */

export function examName(bootstrap: Bootstrap | null, examId: ExamId | null | undefined, lang: Lang): string {
  if (!examId) return "";
  const m = bootstrap?.exams?.[examId];
  if (!m) return examId;
  return lang === "bn" ? m.shortBn : m.shortEn;
}

export function subjectName(bootstrap: Bootstrap | null, subjectId: SubjectId | null | undefined, lang: Lang): string {
  if (!subjectId) return "";
  const m = bootstrap?.subjects?.[subjectId];
  if (!m) return subjectId.replace(/_/g, " ");
  return lang === "bn" ? m.nameBn : m.nameEn;
}

export function chapterTitle(chapter: Pick<ChapterDef, "titleEn" | "titleBn"> | undefined, lang: Lang): string {
  if (!chapter) return "";
  return lang === "bn" ? chapter.titleBn : chapter.titleEn;
}

/** Subjects of an exam, in the official order (EXAM_SUBJECTS). */
export function subjectsOf(bootstrap: Bootstrap | null, examId: ExamId | null | undefined): SubjectId[] {
  if (!examId) return [];
  return bootstrap?.examSubjects?.[examId] ?? [];
}

export const EXAM_ORDER: ExamId[] = ["madhyamik", "hs", "wbjee", "neet"];
