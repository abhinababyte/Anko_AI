/** Response shapes of the Express API in src/server.ts (only the fields the UI reads). */

export type Lang = "en" | "bn";
export type ChipLang = "en" | "bn" | "banglish";
export type LlmMode = "gemini" | "openai" | "adaptive-local";
export type Role = "student" | "teacher";

export type ExamId = "madhyamik" | "hs" | "wbjee" | "neet";
export type SubjectId =
  | "mathematics"
  | "physical_science"
  | "life_science"
  | "physics"
  | "chemistry"
  | "biology"
  | "computer_science"
  | "bengali"
  | "english"
  | "history"
  | "geography";

export interface ExamMeta {
  id: ExamId;
  nameEn: string;
  nameBn: string;
  shortEn: string;
  shortBn: string;
  board: string;
  classLevel: string;
}

export interface SubjectMeta {
  id: SubjectId;
  nameEn: string;
  nameBn: string;
}

export interface ChapterDef {
  id: string;
  examId: ExamId;
  subjectId: SubjectId;
  titleEn: string;
  titleBn: string;
  order: number;
  /** present on session / teacher payloads */
  questionCount?: number;
  misconceptionIds?: string[];
}

export interface QuestionOption {
  label: "A" | "B" | "C" | "D";
  value: string;
  textEn: string;
  textBn: string;
}

export interface AskSuggestion {
  en: string;
  bn: string;
}

export interface TeacherProfile {
  id: string;
  name: string;
  nameBn: string;
}

/** Scope echoed by /api/tutor/open. */
export interface CurriculumScopeInfo {
  examId: ExamId;
  subjectId: SubjectId;
  chapterId: string;
  chapters: ChapterDef[];
}

export interface SubjectSyllabusMeta {
  titleEn: string;
  titleBn: string;
  classScope: string;
  pdfFilename: string;
  sourcePaperLabel: string;
}

/** Scope echoed by the teacher routes (locked to the signed cookie's exam + subject). */
export interface TeacherScopeInfo {
  scope: { examId: ExamId | null; subjectId: SubjectId | null; chapterId: string };
  chapters: ChapterDef[];
  subjectSyllabus: SubjectSyllabusMeta | null;
}

export interface GeniffyStatus {
  configured: boolean;
  region?: string;
  lastOkAt: string | null;
  lastError: { op: string; message: string; status: number | null; requestId: string | null; at: string } | null;
  lastRequestId?: string | null;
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
  examId?: ExamId;
  subjectId?: SubjectId;
  chapterId?: string;
  chapterTitleEn?: string;
  chapterTitleBn?: string;
}

export interface Question {
  id: string;
  topic: string;
  misconceptionId: string;
  promptEn: string;
  promptBn: string;
  canonicalAnswer: string;
  commonTrapAnswers: string[];
  hintEn: string;
  hintBn: string;
  reasoningChips: Record<ChipLang, string[]>;
  examId: ExamId;
  subjectId: SubjectId;
  chapterId: string;
  questionFormat: "mcq" | "written";
  examSourceBadge: string;
  options?: QuestionOption[];
}

export interface BootstrapStudent {
  id: string;
  name: string;
  exam: string;
  examId: ExamId;
  language: Lang;
  space: string;
  activeMisconceptions: number;
  masteredMisconceptions: number;
  attemptCount: number;
}

export interface Bootstrap {
  students: BootstrapStudent[];
  topics: string[];
  misconceptions: Record<string, MisconceptionDef>;
  questions: Question[];
  exams: Record<ExamId, ExamMeta>;
  subjects: Record<SubjectId, SubjectMeta>;
  examSubjects: Record<ExamId, SubjectId[]>;
  chapters: ChapterDef[];
  askSuggestions: Partial<Record<ExamId, Partial<Record<SubjectId, AskSuggestion[]>>>>;
  teachers: TeacherProfile[];
  geniffy: GeniffyStatus;
  llmMode: LlmMode;
}

export interface Me {
  authenticated: boolean;
  userId: string;
  role: Role;
  displayName: string;
  /** student: their exam; teacher: the locked exam */
  exam: ExamId | null;
  /** teacher only: the one locked subject */
  subject: SubjectId | null;
  examLabel?: string | null;
  subjectLabel?: string | null;
  expiresAt?: string;
}

export interface SubjectTrapCount {
  active: number;
  mastered: number;
  questions: number;
}

export interface UiMisconception {
  misconceptionId: string;
  examId?: ExamId | null;
  subjectId?: SubjectId | null;
  chapterId?: string | null;
  status: "active" | "mastered";
  streak: number;
  required: number;
  wrongCount: number;
  lastReasoning: string;
  firstSeenDate: string;
  lastUpdatedDate: string;
  masteredDate?: string;
}

export interface UiAttempt {
  id: string;
  date: string;
  topic: string;
  questionId: string;
  questionText: string;
  studentAnswer: string;
  reasoning: string;
  correct: boolean;
  diagnosedMisconceptionId: string | null;
  memoryStatus?: string;
  geniffySourceId?: string;
}

export interface UiStudent {
  id: string;
  name: string;
  exam: string;
  examId?: ExamId;
  subjectId?: SubjectId | null;
  space: string;
  misconceptions: UiMisconception[];
  /** keyed by subject of the student's exam (the API returns a map, not an array) */
  subjectTrapCounts?: Partial<Record<SubjectId, SubjectTrapCount>>;
  recentAttempts: UiAttempt[];
}

export interface EvidenceCard {
  misconceptionId: string;
  titleEn: string;
  titleBn: string;
  topic: string;
  topicBn: string;
  firstSeenDate: string;
  lastSeenDate: string;
  daysAgo: number;
  daysAgoText: { en: string; bn: string };
  lastQuestionText: string;
  lastAnswer: string;
  lastReasoning: string;
  wrongCount: number;
  streak: number;
  required: number;
  geniffySnippet: string | null;
}

export interface PromptPreview {
  studentBriefing: string | null;
  batchBriefing: string | null;
  systemPrompt: string;
  geniffyConfigured: boolean;
}

export interface TutorSession {
  memoryEnabled: boolean;
  student: UiStudent;
  scope: CurriculumScopeInfo;
  question: Question;
  targetedMisconceptionId: string | null;
  chapterFallback?: boolean;
  evidenceCard: EvidenceCard | null;
  tutorGreeting: string;
  memoryPromptPreview: PromptPreview;
}

export interface AttemptResult {
  memoryEnabled: boolean;
  saved: boolean;
  attempt: { id: string | null; correct: boolean; memoryStatus: string; geniffySourceId?: string };
  diagnosis: {
    source: "correct" | "trap_answer" | "reasoning_keyword" | "question_target";
    misconceptionId: string | null;
    language: ChipLang | null;
    matchedKeyword: string | null;
  };
  feedback: string;
  masteryAction: "flagged" | "progress" | "retired_mastered" | "general_correct" | "not_tracked";
  misconceptionState: { streak: number; required: number; status: string } | null;
  misconceptionDef: MisconceptionDef;
  memoryPromptPreview: PromptPreview;
}

export interface AskResult {
  answer: string;
  source: "llm" | "local";
  memoryEnabled: boolean;
  usedMemory: boolean;
  saved: false;
  scope?: { examId: ExamId; subjectId: SubjectId; chapterId: string };
}

export type MemoryStatus = "pending_write" | "reading" | "learned" | "failed" | "correction_pending" | "corrected";

export interface StoreAttempt {
  id: string;
  questionId: string;
  createdAt: string;
  correct: boolean;
  misconception: string | null;
  memoryStatus: MemoryStatus;
  lastError?: string;
}

export interface StudentState {
  id: string;
  attempts: StoreAttempt[];
}

// ---- teacher ----

export interface RankedMisconception {
  misconception: MisconceptionDef;
  activeStudents: Array<{
    id: string;
    name: string;
    wrongCount: number;
    streak: number;
    required: number;
    lastAnswer: string;
    lastReasoning: string;
    reasoningStyle: ChipLang;
    lastUpdatedDate: string;
  }>;
  masteredStudents: Array<{ id: string; name: string; masteredDate?: string }>;
  totalWrongAttempts: number;
  syllabusLine: string | null;
}

export interface SourceRecord {
  id: string;
  status: string;
  title: string | null;
  externalId: string | null;
  saidAt: string | null;
}

export interface TeacherOverview extends TeacherScopeInfo {
  batchSpace: string;
  studentCount?: number;
  metrics: {
    totalStudents: number;
    studentsWithActiveTraps: number;
    activePods: number;
    masteredCount: number;
    topTrap: { misconceptionId: string; titleEn: string; titleBn: string; activeStudents: number } | null;
  };
  syllabus: {
    loaded: boolean;
    sourceCount: number;
    groundedIn: "geniffy_batch_context" | "subject_syllabus_summary" | "local_syllabus_file" | "none";
    lastUpload: { filename: string; reused: boolean } | null;
  };
  batchContext: { contextText: string; sources: SourceRecord[] };
  rankedMisconceptions: RankedMisconception[];
  tomorrowPlan: string[];
  geniffyStatus: GeniffyStatus;
}

export interface Drilldown {
  profile: { id: string; name: string; exam: string; reasoningStyle: ChipLang; space: string };
  active: DrillRow[];
  mastered: DrillRow[];
  timeline: Array<{
    id: string;
    date: string;
    questionId: string;
    topic?: string;
    questionText?: string;
    answer: string;
    reasoning: string;
    correct: boolean;
    misconceptionId: string | null;
    memoryStatus?: string;
  }>;
  observations: Array<{ id: string; misconceptionId: string; note: string; createdAt: string; date?: string; memoryStatus: string }>;
}

export interface DrillRow {
  misconceptionId: string;
  titleEn: string;
  titleBn: string;
  topic?: string;
  status: "active" | "mastered";
  streak: number;
  required: number;
  wrongCount: number;
  firstSeenDate: string;
  lastReasoning: string;
  masteredDate?: string;
}

export interface ReopenResponse {
  observation: { id: string; misconceptionId: string; note: string; memoryStatus: string };
  student: Drilldown;
}

export interface Worksheet extends Partial<TeacherScopeInfo> {
  language: Lang;
  title: string;
  batchId: string;
  date: string;
  instructions: string;
  sections: Array<{
    misconceptionId: string;
    title: string;
    topic: string;
    studentsAffected: string[];
    whyStudentsFail: string;
    studentQuote: string | null;
    syllabusLine: string | null;
    workedExample: { questionId: string; question: string; trapAnswer: string; trapReasoning: string; correctAnswer: string; correctMethod: string };
    practice: Array<{ n: number; questionId: string; prompt: string }>;
  }>;
  answerKey: Array<{ n: number; questionId: string; answer: string; hint: string }>;
  markdown: string;
}

export interface SyllabusUpload {
  batchSpace: string;
  filename: string;
  source: { id: string } | null;
  reused: boolean;
  geniffyConfigured: boolean;
  /** subject syllabus sync only */
  externalId?: string;
  examId?: ExamId;
  subjectId?: SubjectId;
  titleEn?: string;
  titleBn?: string;
}

export interface SyncResponse {
  sync: { skipped: boolean; reason?: string; results: Array<{ studentId: string; status: string }> };
  overview: TeacherOverview;
}

// ---- memory inspector ----

export interface InspectedMemory {
  id: number;
  text: string;
  kind: string;
  status: string;
  saidAt: string | null;
  quote: string | null;
}

export interface Inspection {
  student: { id: string; name: string; space: string };
  geniffy: { configured: boolean; contextText: string; sources: SourceRecord[]; exportError?: string | null };
  activeMemories: InspectedMemory[];
  retiredMemories: InspectedMemory[];
  localMisconceptions: { active: UiMisconception[]; mastered: UiMisconception[] };
  geniffyStatus: GeniffyStatus;
  llmMode: LlmMode;
}

export interface CorrectResponse {
  result: { id: number; corrected: boolean; missing: boolean; failed: { error: string } | null };
  inspection: Inspection;
}

export interface ForgetResponse {
  forgotten: boolean;
  studentId: string;
  space: string;
  geniffyForgotten: boolean;
}
