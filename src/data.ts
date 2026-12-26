/**
 * অঙ্ক AI curriculum entry point.
 *
 * The data now lives in `src/curriculum/` (taxonomy, one module per exam, the cohort and
 * Ask suggestions). This file re-exports it so every existing import of `./data.js`
 * keeps the exact same names and types.
 */
export type {
  AttemptRecord,
  Confidence,
  KeywordSet,
  Language,
  MisconceptionDef,
  OptionLabel,
  QuestionFormat,
  QuestionItem,
  QuestionOption,
  ReasoningChips,
  ReasoningLanguage,
  StudentProfile,
  StudentRecord,
  TeacherProfile,
} from "./curriculum/types.js";

export {
  CHAPTERS,
  EXAM_IDS,
  EXAM_META,
  EXAM_SUBJECTS,
  SUBJECT_IDS,
  SUBJECT_META,
  chaptersFor,
  examHasSubject,
  examSubjectPairs,
  findChapter,
  isExamId,
  isSubjectId,
  type ChapterDef,
  type ExamId,
  type ExamMeta,
  type SubjectId,
  type SubjectMeta,
} from "./curriculum/taxonomy.js";

export {
  MISCONCEPTIONS,
  QUESTION_BANK,
  findQuestion,
  misconceptionsFor,
  questionsFor,
  questionsForSubject,
} from "./curriculum/bank.js";

export {
  BATCH_ID,
  COHORT_REFERENCE_DATE,
  EXAM_LABEL,
  PRIMARY_DEMO_IDS,
  REASONING_STYLE,
  STUDENT_PROFILES,
  TEACHER_PROFILES,
  createInitialStudents,
  shiftDate,
} from "./curriculum/cohort.js";

export { ASK_SUGGESTIONS, askSuggestionsFor, type AskSuggestion } from "./curriculum/ask.js";

export {
  MULTI_EXAM_SYLLABUS_MD,
  SYLLABI,
  buildMultiExamSyllabusMd,
  syllabiForExam,
  syllabusFor,
  type SyllabusClassScope,
  type SyllabusEntry,
  type SyllabusPageSlice,
  type SyllabusSource,
} from "./curriculum/syllabus.js";

/** Convenience aliases named in the V2 plan. */
export { EXAM_META as EXAMS, SUBJECT_META as SUBJECTS } from "./curriculum/taxonomy.js";
