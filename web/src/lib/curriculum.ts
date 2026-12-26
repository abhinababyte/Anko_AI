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

const CLASS_SCOPE: Record<ExamId, { en: string; bn: string }> = {
  madhyamik: { en: "Class X only", bn: "শুধু দশম শ্রেণি" },
  hs: { en: "Class XII only", bn: "শুধু দ্বাদশ শ্রেণি" },
  wbjee: { en: "Class XI + XII", bn: "একাদশ + দ্বাদশ শ্রেণি" },
  neet: { en: "Class XI + XII", bn: "একাদশ + দ্বাদশ শ্রেণি" },
};

/** Which classes an exam's official syllabus covers. */
export function classScope(examId: ExamId | null | undefined, lang: Lang): string {
  return examId ? CLASS_SCOPE[examId][lang] : "";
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

/** A question topic in the reader's language (attempts store only the English name). */
export function topicName(bootstrap: Bootstrap | null, topic: string, lang: Lang): string {
  if (lang === "en") return topic;
  return Object.values(bootstrap?.misconceptions ?? {}).find((m) => m.topic === topic)?.topicBn ?? topic;
}
