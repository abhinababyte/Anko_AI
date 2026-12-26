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
  /** remote calls made by this server process, and the one that finished last */
  calls: number;
  failures: number;
  lastOp: string | null;
  lastLatencyMs: number | null;
  lastOkAt: string | null;
  lastError: { op: string; message: string; status: number | null; requestId: string | null; at: string } | null;
  /** X-Request-ID of the last failed call */
  lastRequestId?: string | null;
}

/** POST /api/memory/query */
export interface MemoryQueryResponse {
  configured: boolean;
  space: string;
  question: string;
  contextText: string;
  briefing: string;
  latencyMs: number;
  queriedAt: string;
  geniffyStatus: GeniffyStatus;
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
  /** topic lookup only: the answers never leave the server here */
  questions: Array<Pick<Question, "id" | "topic">>;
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
  /** registered accounts only: the language they chose */
  language?: Lang;
}

/** GET /api/auth/me: the signed-in person's own profile card. */
export interface Profile extends Omit<Me, "language"> {
  /** null for the shared demo profiles */
  email: string | null;
  isRegistered: boolean;
  language: Lang | null;
  /** students only: their Geniffy space */
  spaceId: string | null;
}

/** A student's question to a teacher of the same exam and subject, and its solution. */
export interface Doubt {
  id: string;
  studentName: string;
  exam: ExamId;
  subject: SubjectId;
  questionText: string;
  /** whether there is a photo; it comes from /api/doubts/:id/image/:kind */
  questionImage: boolean;
  status: "open" | "answered";
  createdAt: string;
  answeredAt?: string;
  teacherName?: string;
  solutionText?: string;
  solutionImage: boolean;
}

export interface NewAccount {
  role: Role;
  name: string;
  email: string;
  password: string;
  exam: ExamId;
  /** teachers only: the one subject the account is locked to */
  subject?: SubjectId;
  language: Lang;
}

export interface SubjectTrapCount {
  active: number;
  mastered: number;
  questions: number;
}

export type Confidence = "sure" | "unsure";
export type ConfidenceFlag = "confident_blind_spot" | "fragile_solve";

/** Derived by the server from real attempts; per trap and student. */
export interface ConfidenceStats {
  confidentBlindSpots: number;
  fragileSolves: number;
  relapseCount: number;
  lastConfidence: Confidence | null;
}

export type JourneyBadge = "trap_logged" | "relapsed" | "reopened" | "progress" | "mastered" | "solved" | ConfidenceFlag;

export interface JourneyEvent {
  id: string;
  at: string;
  date: string;
  misconceptionId: string | null;
  titleEn: string | null;
  titleBn: string | null;
  /** main one first */
  badges: JourneyBadge[];
  streak: number;
  required: number;
  questionId?: string;
  answer?: string;
  reasoning?: string;
  confidence?: Confidence;
  note?: string;
  sourceId?: string;
}

/** The app's own recall estimate for a mastered trap on the session date (src/retention.ts). */
export interface RetentionInfo {
  score: number;
  percent: number;
  tier: "strong" | "fading" | "at_risk";
  stabilityDays: number;
  /** whole days since the trap was last solved correctly */
  daysElapsed: number;
  fragile: boolean;
}

export interface UiMisconception extends ConfidenceStats {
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
  /** mastered traps only */
  retention?: RetentionInfo;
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
  confidenceFlag: ConfidenceFlag | null;
  /** one sentence for the flag, in the session language */
  confidenceNote: string | null;
  masteryAction: "flagged" | "progress" | "retired_mastered" | "general_correct" | "not_tracked";
  misconceptionState: { streak: number; required: number; status: string } | null;
  misconceptionDef: MisconceptionDef;
  memoryPromptPreview: PromptPreview;
}

export type MockSelectionReason = "blind_spot_priority" | "active_trap" | "retention_check" | "syllabus_practice" | "generic_practice";

/** POST /api/tutor/mock: question text only, never answers. */
export interface MiniMockQuestion {
  questionId: string;
  promptEn: string;
  promptBn: string;
  questionFormat: "mcq" | "written";
  options?: QuestionOption[];
  topic: string;
  topicBn: string;
  examSourceBadge: string;
  subjectId: SubjectId;
  chapterId: string;
  selectionReason: MockSelectionReason;
  /** memory on only */
  reviewReason?: "blind_spot" | "active_trap" | "fading_memory" | "retired_check" | "new";
  /** fading_memory only */
  retentionPercent?: number;
}

export interface MiniMock {
  memoryEnabled: boolean;
  examId: ExamId;
  subjectId: SubjectId | null;
  total: number;
  questions: MiniMockQuestion[];
}

export interface MiniMockItemResult {
  questionId: string;
  subjectId: SubjectId;
  topic: string;
  topicBn: string;
  promptEn: string;
  promptBn: string;
  studentAnswer: string;
  canonicalAnswer: string;
  correct: boolean;
  misconceptionId: string;
  diagnosedMisconceptionId: string | null;
  confidence: Confidence | null;
  confidenceFlag: ConfidenceFlag | null;
  masteryAction: AttemptResult["masteryAction"];
  noteEn: string;
  noteBn: string;
}

/** POST /api/tutor/mock/submit */
export interface MiniMockResult {
  score: number;
  total: number;
  memoryEnabled: boolean;
  savedToMemory: boolean;
  sessionDate: string;
  results: MiniMockItemResult[];
  topicBreakdown: Array<{ subjectId: SubjectId; topic: string; topicBn: string; correct: number; total: number; pct: number }>;
  revisionPlan: Array<{
    day: number;
    titleEn: string;
    titleBn: string;
    tasks: Array<{ misconceptionId: string | null; en: string; bn: string }>;
  }>;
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
  activeStudents: Array<ConfidenceStats & {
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
  masteredStudents: Array<ConfidenceStats & { id: string; name: string; masteredDate?: string }>;
  totalWrongAttempts: number;
  confidentBlindSpots: number;
  syllabusLine: string | null;
  syllabusLineBn: string | null;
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
  /** oldest first */
  journey: JourneyEvent[];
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

export interface DrillRow extends ConfidenceStats {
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
  /** exam and subject, in the worksheet's language */
  batchLabel: string;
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
  sourceId: string | null;
  quote: string | null;
  /** Geniffy holds a contradicting memory */
  clash: boolean;
}

/** One version from GET /api/memory/:id/history. */
export interface MemoryVersion extends InspectedMemory {
  /** still believed by Geniffy; false for struck, superseded and ended versions */
  active: boolean;
}

export interface MemoryHistoryResponse {
  memory: MemoryVersion;
  /** as Geniffy returns it, oldest first; it usually includes `memory` itself */
  history: MemoryVersion[];
  latencyMs: number;
  geniffyStatus: GeniffyStatus;
}

export interface Inspection {
  student: { id: string; name: string; space: string };
  geniffy: { configured: boolean; contextText: string; sources: SourceRecord[]; exportError?: string | null };
  /** clashes first, then newest first */
  activeMemories: InspectedMemory[];
  clashCount: number;
  retiredMemories: InspectedMemory[];
  localMisconceptions: { active: UiMisconception[]; mastered: UiMisconception[] };
  /** oldest first */
  journey: JourneyEvent[];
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
