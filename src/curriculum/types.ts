/**
 * Shared curriculum types. Re-exported unchanged through src/data.ts, so every
 * existing import of these names keeps compiling.
 */
import type { ExamId, SubjectId } from "./taxonomy.js";

export type Language = "en" | "bn";
/** Chip / keyword languages: English, Bengali script, and Banglish (Romanized Bengali). */
export type ReasoningLanguage = "en" | "bn" | "banglish";

export interface KeywordSet {
  en: string[];
  bn: string[];
  banglish: string[];
}

export interface MisconceptionDef {
  id: string;
  topic: string;
  topicBn: string;
  titleEn: string;
  titleBn: string;
  explanationEn: string;
  explanationBn: string;
  remedyEn: string;
  remedyBn: string;
  masteryTarget: number;
  /**
   * Phrases that, inside a WRONG attempt's reasoning, deterministically point to
   * this misconception. Matched case-, space- and punctuation-insensitively.
   */
  reasoningKeywords: KeywordSet;
  /** Words that make a free-form question "about" this topic (Ask Tutor fallback). */
  topicKeywords: string[];
  /** Exam, subject and syllabus chapter this trap belongs to (V2). */
  examId: ExamId;
  subjectId: SubjectId;
  chapterId: string;
  chapterTitleEn: string;
  chapterTitleBn: string;
}

/**
 * One-tap reasoning chips. Convention (relied on by the UI demo buttons):
 *   [0] the typical mistaken reasoning, [1] the correct method, [2] another mistaken variant.
 */
export type ReasoningChips = KeywordSet;

export type OptionLabel = "A" | "B" | "C" | "D";

export interface QuestionOption {
  label: OptionLabel;
  /** The answer value that is graded (also accepted as the bare letter). */
  value: string;
  textEn: string;
  textBn: string;
}

export type QuestionFormat = "mcq" | "written";

export interface QuestionItem {
  id: string;
  topic: string;
  misconceptionId: string;
  promptEn: string;
  promptBn: string;
  acceptedAnswers: string[];
  canonicalAnswer: string;
  commonTrapAnswers: string[];
  hintEn: string;
  hintBn: string;
  reasoningChips: ReasoningChips;
  /** V2: where the question sits and where it comes from. */
  examId: ExamId;
  subjectId: SubjectId;
  chapterId: string;
  questionFormat: QuestionFormat;
  /** e.g. "WBBSE Madhyamik 2019 · Q1.13" for a past-paper item, "… · Board-style" for a modelled one. */
  examSourceBadge: string;
  /** Present (A–D) when questionFormat is "mcq". */
  options?: QuestionOption[];
}

export interface StudentRecord {
  id: string;
  name: string;
  exam: string;
  examId: ExamId;
  batchId: string;
  language: Language;
  /** Tracks active vs mastered misconceptions locally for instant UI & mastery streak (2 right answers -> retire in Geniffy). */
  misconceptions: Record<
    string,
    {
      misconceptionId: string;
      status: "active" | "mastered";
      streak: number;
      wrongCount: number;
      lastReasoning: string;
      firstSeenDate: string;
      lastUpdatedDate: string;
      masteredDate?: string;
      geniffySourceId?: string;
    }
  >;
  attempts: AttemptRecord[];
}

/** How sure the student said they were before submitting. Always optional. */
export type Confidence = "sure" | "unsure";

export interface AttemptRecord {
  id: string;
  date: string;
  topic: string;
  questionId: string;
  questionText: string;
  studentAnswer: string;
  reasoning: string;
  correct: boolean;
  confidence?: Confidence;
  diagnosedMisconceptionId: string | null;
  masteryAction?: "flagged" | "progress" | "retired_mastered" | "general_correct";
  geniffySourceId?: string;
  examId: ExamId;
  subjectId: SubjectId;
  chapterId: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  /** Human-readable exam label, e.g. "Madhyamik (Class X)" (kept for the UI and tests). */
  exam: string;
  examId: ExamId;
  language: Language;
}

export interface TeacherProfile {
  id: string;
  name: string;
  nameBn: string;
}
