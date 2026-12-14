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
}

/**
 * One-tap reasoning chips. Convention (relied on by the UI demo buttons):
 *   [0] the typical mistaken reasoning, [1] the correct method, [2] another mistaken variant.
 */
export type ReasoningChips = KeywordSet;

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
}

export interface StudentRecord {
  id: string;
  name: string;
  exam: string;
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

export interface AttemptRecord {
  id: string;
  date: string;
  topic: string;
  questionId: string;
  questionText: string;
  studentAnswer: string;
  reasoning: string;
  correct: boolean;
  diagnosedMisconceptionId: string | null;
  masteryAction?: "flagged" | "progress" | "retired_mastered" | "general_correct";
  geniffySourceId?: string;
}

export const BATCH_ID = "madhyamik_2026";

export interface StudentProfile {
  id: string;
  name: string;
  exam: string;
  language: Language;
}

// ---------------------------------------------------------------------------
// Synthetic cohort (TEST DATA ONLY — fictional students, no real people)
// ---------------------------------------------------------------------------

/** Dates in the seed history are "N days before" this date unless a caller passes another. */
export const COHORT_REFERENCE_DATE = "2026-12-12";

/** The four interactive demo accounts. arjun starts empty for the 4-step demo. */
export const PRIMARY_DEMO_IDS = ["arjun", "priya", "rohan", "ananya"] as const;

/** [days before reference date, questionId, the student's literal answer, their literal reasoning] */
type HistoryRow = [daysAgo: number, questionId: string, answer: string, reasoning: string];

interface CohortSeed extends StudentProfile {
  /** language the student usually reasons in (EN / বাংলা / Banglish) */
  reasoningStyle: ReasoningLanguage;
  history: HistoryRow[];
}

const MADHYAMIK = "Madhyamik (Class X)";
const WBJEE = "WBJEE Foundation";

const COHORT: CohortSeed[] = [
  { id: "arjun", name: "Arjun Sen", exam: MADHYAMIK, language: "en", reasoningStyle: "en", history: [] },
  {
    id: "priya",
    name: "Priya Chatterjee",
    exam: MADHYAMIK,
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [4, "frac_1", "2/5", "হর ২ আর ৩ যোগ করে ৫ করেছি, লব ১+১=২।"],
      [3, "alg_1", "3x - 4", "বন্ধনীর বাইরে মাইনাস শুধু প্রথম পদের সাথে গুণ করেছিলাম।"],
      [2, "frac_2", "2/10", "আবার হরে হর যোগ করে ফেলেছি।"],
      [1, "alg_2", "4a + 5", "-(3a - 5) = -3a + 5, তাই 4a + 5।"],
    ],
  },
  {
    id: "rohan",
    name: "Rohan Das",
    exam: WBJEE,
    language: "en",
    reasoningStyle: "en",
    history: [
      [7, "iden_1", "a² - b²", "Squared each term, so (a - b)² = a² - b²."],
      [6, "iden_2", "x² + 6x + 9", "(x + 3)² = x² + 2·x·3 + 9."],
      [5, "iden_3", "4y² - 20y + 25", "a = 2y, b = 5, so the middle term is 20y."],
      [3, "frac_3", "3/8", "Added top numbers and bottom numbers separately."],
      [2, "quad_1", "5", "Square root of 25 is 5 so x = 5."],
      [1, "quad_2", "4", "x² = 16 so x = 4, only one root."],
    ],
  },
  {
    id: "ananya",
    name: "Ananya Roy",
    exam: MADHYAMIK,
    language: "en",
    reasoningStyle: "en",
    history: [
      [4, "alg_1", "3x - 4", "Kept -4 as minus when removing brackets."],
      [2, "alg_3", "5y - 6", "Didn't change the sign of -6 again."],
      [1, "trig_1", "√3/2", "Thought sin 30 is root 3 by 2."],
    ],
  },
  {
    id: "sourav",
    name: "Sourav Ghosh",
    exam: MADHYAMIK,
    language: "en",
    reasoningStyle: "en",
    history: [
      [9, "frac_2", "2/10", "I added the denominators 4+6=10."],
      [6, "frac_3", "3/8", "Added the bottom numbers 3 and 5."],
      [3, "iden_2", "x² + 9", "Square of x is x² and square of 3 is 9."],
    ],
  },
  {
    id: "moumita",
    name: "Moumita Pal",
    exam: MADHYAMIK,
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [8, "quad_1", "5", "২৫ এর বর্গমূল ৫, শুধু ধনাত্মক মান হয়।"],
      [5, "frac_1", "2/5", "লবে লব আর হরে হর যোগ করেছি।"],
      [2, "quad_3", "7", "একটাই মূল, ৭।"],
    ],
  },
  {
    id: "rahul",
    name: "Rahul Mondal",
    exam: MADHYAMIK,
    language: "en",
    reasoningStyle: "banglish",
    history: [
      [10, "alg_2", "4a - 5", "bracket khulle sign change kori ni."],
      [7, "alg_3", "5y + 6", "ebar -(4y - 6) = -4y + 6 korechi."],
      [5, "alg_1", "3x + 4", "minus diye duto pod-ei gun korechi."],
      [3, "frac_2", "1/5", "hor duto jog kore 2/10 = 1/5 korechi."],
    ],
  },
  {
    id: "tanisha",
    name: "Tanisha Bose",
    exam: WBJEE,
    language: "en",
    reasoningStyle: "en",
    history: [
      [6, "trig_2", "√3", "Swapped sin and cos: used √3/2 for sin 30."],
      [4, "trig_3", "√3/2", "sin 60° = cos 30° = √3/2."],
      [2, "iden_1", "a² - b²", "I just squared both terms."],
    ],
  },
  {
    id: "debjit",
    name: "Debjit Saha",
    exam: MADHYAMIK,
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [9, "alg_1", "3x - 4", "-4 এর চিহ্ন বদলাইনি।"],
      [5, "frac_3", "3/8", "নিচের সংখ্যা যোগ করেছি ৩+৫।"],
      [2, "alg_2", "4a - 5", "মাইনাস শুধু 3a এর সাথে, তাই 4a - 5।"],
    ],
  },
  {
    id: "ishita",
    name: "Ishita Banerjee",
    exam: MADHYAMIK,
    language: "en",
    reasoningStyle: "en",
    history: [
      [8, "quad_2", "4", "x can't be negative here."],
      [6, "quad_3", "7, -7", "7² and (-7)² both give 49."],
      [4, "quad_1", "5, -5", "Both 5² and (-5)² are 25."],
      [2, "trig_1", "√3/2", "I mixed up sin and cos."],
    ],
  },
  {
    id: "arnab",
    name: "Arnab Mukherjee",
    exam: WBJEE,
    language: "en",
    reasoningStyle: "banglish",
    history: [
      [7, "iden_3", "4y² - 25", "prottek tar borgo korechi: 4y² - 25."],
      [4, "iden_2", "x² + 9", "2ab bhule gechi."],
      [3, "frac_1", "2/5", "upore 1+1=2 ar nicher duto jog 2+3=5."],
    ],
  },
  {
    id: "riya",
    name: "Riya Dutta",
    exam: MADHYAMIK,
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [10, "trig_1", "√3/2", "ভেবেছিলাম sin 30 = √3/2।"],
      [8, "trig_2", "3/2", "sin 30° = 1/2 এবং cos 60° = 1/2, তাই 3/2।"],
      [6, "trig_3", "√3/2", "sin 60° = cos 30° = √3/2।"],
      [3, "alg_3", "5y - 6", "শুধু প্রথম পদ ঋণাত্মক হয়।"],
    ],
  },
  {
    id: "subham",
    name: "Subham Halder",
    exam: MADHYAMIK,
    language: "en",
    reasoningStyle: "banglish",
    history: [
      [5, "quad_2", "4", "x² = 16 tai x = 4, ekta root."],
      [3, "frac_3", "3/8", "niche niche jog korechi 3+5."],
      [2, "alg_1", "3x - 4", "sign bodlai ni."],
    ],
  },
  {
    id: "payel",
    name: "Payel Sarkar",
    exam: MADHYAMIK,
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [9, "iden_1", "a² - b²", "প্রতিটি পদের বর্গ করেছি, তাই a² - b²।"],
      [6, "iden_2", "x² + 6x + 9", "(x + 3)² = x² + 6x + 9, মাঝের পদ 2·x·3।"],
      [4, "iden_3", "4y² - 20y + 25", "a = 2y, b = 5: 4y² - 20y + 25।"],
      [2, "frac_2", "2/10", "উপরে ১+১=২ আর হর ৪+৬=১০ যোগ করেছি।"],
    ],
  },
];

export const STUDENT_PROFILES: Record<string, StudentProfile> = Object.fromEntries(
  COHORT.map(({ id, name, exam, language }) => [id, { id, name, exam, language }])
);

/** Usual reasoning language per student (for the teacher view). */
export const REASONING_STYLE: Record<string, ReasoningLanguage> = Object.fromEntries(
  COHORT.map((s) => [s.id, s.reasoningStyle])
);

export function findQuestion(id: string): QuestionItem | undefined {
  return QUESTION_BANK.find((q) => q.id === id);
}

export function questionsFor(misconceptionId: string): QuestionItem[] {
  return QUESTION_BANK.filter((q) => q.misconceptionId === misconceptionId);
}

// ---------------------------------------------------------------------------
// The 5 core Madhyamik maths misconceptions
// ---------------------------------------------------------------------------

export const MISCONCEPTIONS: Record<string, MisconceptionDef> = {
  adding_denominators: {
    id: "adding_denominators",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ (Fractions)",
    titleEn: "Adding denominators directly in unlike fractions",
    titleBn: "অসম হরের ভগ্নাংশে সরাসরি হর যোগ করা",
    explanationEn:
      "Adds numerators together and denominators together (e.g. 1/2 + 1/3 = 2/5) instead of finding a common denominator via LCM.",
    explanationBn:
      "লবগুলোর সাথে লব এবং হরগুলোর সাথে হর সরাসরি যোগ করে ফেলা (যেমন 1/2 + 1/3 = 2/5), হরের ল.সা.গু. করে সমহর না করে।",
    remedyEn: "Convert both fractions to the LCM of their denominators first, then add only the numerators.",
    remedyBn: "প্রথমে দুটি ভগ্নাংশের হরগুলোর ল.সা.গু. নিয়ে সমহর করো, তারপর শুধু লবগুলো যোগ করো।",
    masteryTarget: 2,
    reasoningKeywords: {
      en: [
        "added the denominators",
        "add the denominators",
        "added denominators",
        "adding denominators",
        "denominators together",
        "added the bottom",
        "add the bottom",
        "bottom numbers",
        "top and bottom",
        "numerators and denominators separately",
        "2+3=5",
        "4+6=10",
        "3+5=8",
      ],
      bn: ["হর যোগ", "হরগুলো যোগ", "হর দুটো যোগ", "হরে হর", "লবে লব", "নিচের সংখ্যা যোগ"],
      banglish: [
        "hor jog",
        "hor gulo jog",
        "hor duto jog",
        "nicher duto jog",
        "nicher sonkha jog",
        "niche niche jog",
        "lob e lob",
        "hor e hor",
        "upore upore",
      ],
    },
    topicKeywords: ["fraction", "denominator", "numerator", "lcm", "ভগ্নাংশ", "হর", "লব", "ল.সা.গু", "vognangso", "vognangsho", "bhognangso", "bhognangsho", "hor", "lob", "jog", "losagu"],
  },
  sign_distribution: {
    id: "sign_distribution",
    topic: "Algebraic Signs",
    topicBn: "বীজগাণিতিক চিহ্ন (Algebra)",
    titleEn: "Forgetting to flip inner sign after minus bracket",
    titleBn: "ঋণাত্মক চিহ্নের পর বন্ধনীর ভেতরের চিহ্ন না বদলানো",
    explanationEn: "Keeps the inner sign unchanged when expanding -(a - b), writing -a - b instead of -a + b.",
    explanationBn: "-(a - b) ভাঙার সময় ভেতরের চিহ্ন বদলাতে ভুলে গিয়ে -a - b লিখে ফেলা, যেখানে সঠিক উত্তর -a + b।",
    remedyEn: "Multiply every term inside the bracket by -1: minus times minus becomes plus.",
    remedyBn: "বন্ধনীর ভেতরের প্রতিটি পদকে -1 দিয়ে গুণ করো: মাইনাসে মাইনাসে প্লাস হয়।",
    masteryTarget: 2,
    reasoningKeywords: {
      en: [
        "kept the minus",
        "kept minus",
        "kept the sign",
        "minus only",
        "only the first term",
        "only first term",
        "didn't change the sign",
        "did not change the sign",
        "forgot to change the sign",
        "sign stays",
        "sign stays the same",
      ],
      bn: ["চিহ্ন বদলাইনি", "চিহ্ন বদলায়নি", "চিহ্ন বদলাতে ভুলে", "শুধু প্রথম পদ", "চিহ্ন একই", "মাইনাস শুধু", "চিহ্ন পরিবর্তন করিনি"],
      banglish: [
        "bracket khulle sign change",
        "bracket khule sign",
        "sign change kori ni",
        "sign bodlai ni",
        "sign bodlaini",
        "sign same rekhechi",
        "minus shudhu prothom",
        "shudhu prothom pod",
        "prothom term e minus",
      ],
    },
    topicKeywords: ["bracket", "minus", "sign", "expand", "বন্ধনী", "চিহ্ন", "মাইনাস", "bondhoni", "chinho", "chihno", "chinnho", "biyog"],
  },
  quadratic_missing_root: {
    id: "quadratic_missing_root",
    topic: "Quadratic Equations",
    topicBn: "দ্বিঘাত সমীকরণ (Quadratics)",
    titleEn: "Dropping the negative root when solving x² = k",
    titleBn: "x² = k সমাধানে ঋণাত্মক মূল (±) বাদ দেওয়া",
    explanationEn: "Reports only the positive square root (e.g. x = 5 for x² = 25) and misses x = -5.",
    explanationBn: "x² = 25 থেকে শুধু ধনাত্মক বর্গমূল x = 5 লেখা এবং x = -5 বাদ দিয়ে দেওয়া।",
    remedyEn: "Check both positive and negative values: both (+a)² and (-a)² equal a².",
    remedyBn: "সবসময় ধনাত্মক ও ঋণাত্মক দুটি মানই যাচাই করো, কারণ (-a)²-ও +a² হয়।",
    masteryTarget: 2,
    reasoningKeywords: {
      en: [
        "only positive",
        "positive root",
        "just the positive",
        "one root",
        "only one root",
        "only one answer",
        "negative is not possible",
        "can't be negative",
        "cannot be negative",
        "square root of 25 is 5",
        "square root of 49 is 7",
      ],
      bn: ["শুধু ধনাত্মক", "একটাই মূল", "একটি মূল", "একটা বীজ", "ঋণাত্মক হয় না", "ঋণাত্মক হবে না"],
      banglish: [
        "ektai root",
        "ekta root",
        "root ekta",
        "ektai uttor",
        "ekta answer",
        "shudhu positive",
        "negative hoy na",
        "negative hobe na",
      ],
    },
    topicKeywords: ["quadratic", "root", "x²", "x^2", "square root", "দ্বিঘাত", "বীজ", "মূল", "dighat", "dwighat", "somikoron", "mool", "bij"],
  },
  trig_ratio_swap: {
    id: "trig_ratio_swap",
    topic: "Trigonometry",
    topicBn: "ত্রিকোণমিতি (Trigonometry)",
    titleEn: "Swapping sin θ and cos θ standard values",
    titleBn: "sin θ এবং cos θ-এর মান গুলিয়ে ফেলা",
    explanationEn: "Confuses sin 30° (1/2) with cos 30° (√3/2) or mixes up opposite vs adjacent sides.",
    explanationBn: "sin 30° (1/2) এবং cos 30° (√3/2)-এর মান কিংবা লম্ব ও ভূমির অনুপাত উল্টে ফেলা।",
    remedyEn: "Anchor sin 0° = 0 and sin 30° = 1/2 (sin grows from 0 to 1 as angle rises from 0° to 90°).",
    remedyBn: "মনে রাখো sin 0° = 0 থেকে sin 90° = 1 পর্যন্ত বাড়ে, তাই sin 30° = 1/2 এবং cos 30° = √3/2।",
    masteryTarget: 2,
    reasoningKeywords: {
      en: [
        "sin 30 is root 3",
        "root 3 by 2",
        "mixed up sin and cos",
        "swapped sin and cos",
        "sin and cos are the same",
        "thought sin was cos",
        "sin 60 is 1/2",
        "cos 60 is root 3",
      ],
      bn: ["sin আর cos গুলিয়ে", "গুলিয়ে ফেলেছি", "উল্টে ফেলেছি", "লম্ব আর ভূমি উল্টে", "sin ও cos এর মান এক"],
      banglish: ["sin cos guliye", "guliye felechi", "ulte felechi", "sin cos ulte", "sin ar cos ek", "lombo ar bhumi ulte"],
    },
    topicKeywords: ["sin", "cos", "tan", "trigonometry", "ত্রিকোণমিতি", "trikonomiti", "trikonmiti"],
  },
  bracket_expansion_power: {
    id: "bracket_expansion_power",
    topic: "Algebraic Identities",
    topicBn: "বীজগাণিতিক অভেদ (Algebraic Identities)",
    titleEn: "Squaring a binomial without the ±2ab middle term",
    titleBn: "(a ± b)² ভাঙার সময় মাঝের ±2ab পদ বাদ দেওয়া",
    explanationEn:
      "Writes (a - b)² = a² - b² or (a + b)² = a² + b², squaring each term separately and dropping the middle term ±2ab.",
    explanationBn:
      "(a - b)² = a² - b² বা (a + b)² = a² + b² লিখে ফেলা — প্রতিটি পদের আলাদা বর্গ করে মাঝের ±2ab পদটি বাদ দেওয়া।",
    remedyEn:
      "(a ± b)² means (a ± b)(a ± b): multiply it out and you always get a² ± 2ab + b². Check with numbers: (3 + 1)² = 16, not 9 + 1 = 10.",
    remedyBn:
      "(a ± b)² মানে (a ± b)(a ± b): গুণ করলে সবসময় a² ± 2ab + b² পাবে। সংখ্যা দিয়ে যাচাই করো: (3 + 1)² = 16, 9 + 1 = 10 নয়।",
    masteryTarget: 2,
    reasoningKeywords: {
      en: [
        "forgot 2ab",
        "forgot the 2ab",
        "no middle term",
        "without the middle term",
        "without 2ab",
        "squared each term",
        "square each term",
        "squared both terms",
        "just squared",
        "a^2 - b^2",
        "a² - b²",
      ],
      bn: ["2ab বাদ", "2ab ভুলে", "মাঝের পদ", "প্রতিটি পদের বর্গ", "দুটো পদের আলাদা বর্গ", "আলাদা আলাদা বর্গ"],
      banglish: [
        "2ab bhule",
        "2ab bad",
        "2ab baad",
        "majher pod",
        "majher term",
        "duto borgo",
        "dutor borgo",
        "alada alada borgo",
        "prottek tar borgo",
        "shudhu borgo",
      ],
    },
    topicKeywords: ["identity", "identities", "(a+b)", "(a-b)", "2ab", "expand", "অভেদ", "বর্গ", "obhed", "abhed", "borgo", "sutro"],
  },
};

// ---------------------------------------------------------------------------
// 15 questions: 3 distinct variants per misconception
// ---------------------------------------------------------------------------

export const QUESTION_BANK: QuestionItem[] = [
  // Fractions (ids/answers kept stable: Part 1 tests rely on frac_1..3)
  {
    id: "frac_1",
    topic: "Fractions",
    misconceptionId: "adding_denominators",
    promptEn: "Simplify: 1/2 + 1/3",
    promptBn: "সরল করো: 1/2 + 1/3",
    acceptedAnswers: ["5/6"],
    canonicalAnswer: "5/6",
    commonTrapAnswers: ["2/5"],
    hintEn: "Find the LCM of denominators 2 and 3 first (which is 6).",
    hintBn: "প্রথমে ২ ও ৩-এর ল.সা.গু. (৬) বের করে সমহর করো।",
    reasoningChips: {
      en: [
        "I added the numerators 1+1=2 and the denominators 2+3=5.",
        "LCM of 2 and 3 is 6, so 3/6 + 2/6 = 5/6.",
        "I added top and bottom numbers separately.",
      ],
      bn: ["লব ১+১=২ আর হর ২+৩=৫ যোগ করেছি।", "২ ও ৩-এর ল.সা.গু. ৬, তাই 3/6 + 2/6 = 5/6।", "লবে লব আর হরে হর যোগ করেছি।"],
      banglish: [
        "upore 1+1=2 ar nicher duto jog 2+3=5.",
        "2 ar 3 er LCM 6, tai 3/6 + 2/6 = 5/6.",
        "lob e lob, hor e hor jog korechi.",
      ],
    },
  },
  {
    id: "frac_2",
    topic: "Fractions",
    misconceptionId: "adding_denominators",
    promptEn: "Compute: 1/4 + 1/6 (write in simplest fraction form)",
    promptBn: "মান নির্ণয় করো: 1/4 + 1/6 (লঘিষ্ঠ আকারে লেখো)",
    acceptedAnswers: ["5/12", "10/24"],
    canonicalAnswer: "5/12",
    commonTrapAnswers: ["2/10", "1/5"],
    hintEn: "LCM of 4 and 6 is 12. Rewrite 1/4 = 3/12 and 1/6 = 2/12.",
    hintBn: "৪ ও ৬-এর ল.সা.গু. ১২। তাই 1/4 = 3/12 এবং 1/6 = 2/12 হবে।",
    reasoningChips: {
      en: [
        "I added 1+1=2 on top and 4+6=10 at the bottom, so 2/10.",
        "LCM of 4 and 6 is 12, so 3/12 + 2/12 = 5/12.",
        "Added the denominators together and simplified 2/10 to 1/5.",
      ],
      bn: ["উপরে ১+১=২ আর হর ৪+৬=১০ যোগ করেছি, তাই 2/10।", "৪ ও ৬-এর ল.সা.গু. ১২, তাই 3/12 + 2/12 = 5/12।", "হর দুটো যোগ করে 2/10 = 1/5 করেছি।"],
      banglish: [
        "upore 1+1=2, nicher duto jog 4+6=10, tai 2/10.",
        "4 ar 6 er LCM 12, tai 3/12 + 2/12 = 5/12.",
        "hor duto jog kore 2/10 = 1/5 korechi.",
      ],
    },
  },
  {
    id: "frac_3",
    topic: "Fractions",
    misconceptionId: "adding_denominators",
    promptEn: "Solve: 2/3 + 1/5",
    promptBn: "সমাধান করো: 2/3 + 1/5",
    acceptedAnswers: ["13/15"],
    canonicalAnswer: "13/15",
    commonTrapAnswers: ["3/8"],
    hintEn: "LCM of 3 and 5 is 15. Convert both fractions to /15 before adding.",
    hintBn: "৩ ও ৫-এর ল.সা.গু. ১৫। যোগের আগে দুটোকেই /15 আকারে নাও।",
    reasoningChips: {
      en: [
        "Top 2+1=3 and bottom 3+5=8, so 3/8.",
        "LCM of 3 and 5 is 15, so 10/15 + 3/15 = 13/15.",
        "I added the bottom numbers 3 and 5.",
      ],
      bn: ["লব ২+১=৩ আর হর ৩+৫=৮, তাই 3/8।", "৩ ও ৫-এর ল.সা.গু. ১৫, তাই 10/15 + 3/15 = 13/15।", "নিচের সংখ্যা যোগ করেছি ৩+৫।"],
      banglish: [
        "upore 2+1=3 ar hor jog 3+5=8, tai 3/8.",
        "3 ar 5 er LCM 15, tai 10/15 + 3/15 = 13/15.",
        "niche niche jog korechi 3+5.",
      ],
    },
  },

  // Algebraic signs
  {
    id: "alg_1",
    topic: "Algebraic Signs",
    misconceptionId: "sign_distribution",
    promptEn: "Simplify: 5x - (2x - 4)",
    promptBn: "সরল করো: 5x - (2x - 4)",
    acceptedAnswers: ["3x+4"],
    canonicalAnswer: "3x + 4",
    commonTrapAnswers: ["3x-4"],
    hintEn: "Distribute the minus sign to BOTH 2x and -4 inside the bracket.",
    hintBn: "বন্ধনীর বাইরের '-' চিহ্ন দিয়ে 2x এবং -4 দুটোকেই গুণ করো।",
    reasoningChips: {
      en: [
        "I kept the minus on -4, so 5x - 2x - 4 = 3x - 4.",
        "-(2x - 4) = -2x + 4, so 5x - 2x + 4 = 3x + 4.",
        "The minus only applies to the first term 2x.",
      ],
      bn: ["-4 এর চিহ্ন বদলাইনি, তাই 3x - 4।", "-(2x - 4) = -2x + 4, তাই 3x + 4।", "মাইনাস শুধু প্রথম পদ 2x এর সাথে গুণ করেছি।"],
      banglish: [
        "bracket khulle sign change kori ni, tai 3x - 4.",
        "-(2x - 4) = -2x + 4, tai 3x + 4.",
        "minus shudhu prothom pod 2x er sathe.",
      ],
    },
  },
  {
    id: "alg_2",
    topic: "Algebraic Signs",
    misconceptionId: "sign_distribution",
    promptEn: "Expand and simplify: 7a - (3a - 5)",
    promptBn: "বন্ধনী তুলে সরল করো: 7a - (3a - 5)",
    acceptedAnswers: ["4a+5"],
    canonicalAnswer: "4a + 5",
    commonTrapAnswers: ["4a-5"],
    hintEn: "Remember: -(-5) becomes +5.",
    hintBn: "মনে রাখো: -(-5) হয়ে যাবে +5।",
    reasoningChips: {
      en: [
        "I kept the sign of -5 when removing the bracket.",
        "-(3a - 5) = -3a + 5, so 7a - 3a + 5 = 4a + 5.",
        "Minus only goes with 3a, so 4a - 5.",
      ],
      bn: ["বন্ধনী তোলার সময় -5 এর চিহ্ন একই রেখেছি।", "-(3a - 5) = -3a + 5, তাই 4a + 5।", "মাইনাস শুধু 3a এর সাথে, তাই 4a - 5।"],
      banglish: [
        "bracket khulle -5 er sign same rekhechi.",
        "-(3a - 5) = -3a + 5, tai 4a + 5.",
        "minus shudhu prothom term e, tai 4a - 5.",
      ],
    },
  },
  {
    id: "alg_3",
    topic: "Algebraic Signs",
    misconceptionId: "sign_distribution",
    promptEn: "Simplify: 9y - (4y - 6)",
    promptBn: "সরল করো: 9y - (4y - 6)",
    acceptedAnswers: ["5y+6"],
    canonicalAnswer: "5y + 6",
    commonTrapAnswers: ["5y-6"],
    hintEn: "Both 4y and -6 get multiplied by -1.",
    hintBn: "4y এবং -6 দুটোকেই -1 দিয়ে গুণ করো।",
    reasoningChips: {
      en: [
        "I didn't change the sign of -6, so 5y - 6.",
        "-(4y - 6) = -4y + 6, so 9y - 4y + 6 = 5y + 6.",
        "Only the first term inside the bracket becomes negative.",
      ],
      bn: ["-6 এর চিহ্ন পরিবর্তন করিনি, তাই 5y - 6।", "-(4y - 6) = -4y + 6, তাই 5y + 6।", "শুধু প্রথম পদ ঋণাত্মক হয়।"],
      banglish: [
        "-6 er sign bodlai ni, tai 5y - 6.",
        "-(4y - 6) = -4y + 6, tai 5y + 6.",
        "shudhu prothom pod minus hoy.",
      ],
    },
  },

  // Quadratic equations
  {
    id: "quad_1",
    topic: "Quadratic Equations",
    misconceptionId: "quadratic_missing_root",
    promptEn: "Solve for all real values of x: x² = 25",
    promptBn: "x-এর সব বাস্তব মান বের করো: x² = 25",
    acceptedAnswers: ["5,-5"],
    canonicalAnswer: "5, -5",
    commonTrapAnswers: ["5"],
    hintEn: "A quadratic equation has two roots: check (-5)² as well as 5².",
    hintBn: "দ্বিঘাত সমীকরণের দুটি বীজ থাকে: (+5)² ও (-5)² দুটোই ২৫ হয়।",
    reasoningChips: {
      en: ["Square root of 25 is 5 so x = 5.", "Both 5² and (-5)² are 25, so x = ±5.", "Only the positive root counts."],
      bn: ["২৫ এর বর্গমূল ৫, তাই x = 5 — একটাই মূল।", "5² ও (-5)² দুটোই ২৫, তাই x = ±5।", "ঋণাত্মক হয় না, শুধু ধনাত্মক।"],
      banglish: ["25 er root 5, ektai root.", "5² ar (-5)² duto-i 25, tai x = ±5.", "negative hoy na, shudhu positive."],
    },
  },
  {
    id: "quad_2",
    topic: "Quadratic Equations",
    misconceptionId: "quadratic_missing_root",
    promptEn: "Find all real roots of: x² - 16 = 0",
    promptBn: "সমীকরণের সব মূল নির্ণয় করো: x² - 16 = 0",
    acceptedAnswers: ["4,-4"],
    canonicalAnswer: "4, -4",
    commonTrapAnswers: ["4"],
    hintEn: "Factor as (x - 4)(x + 4) = 0 so you don't drop the negative root.",
    hintBn: "(x - 4)(x + 4) = 0 উৎপাদকে বিশ্লেষণ করলে দুটি মানই পাবে।",
    reasoningChips: {
      en: ["x² = 16 so x = 4, only one root.", "(x - 4)(x + 4) = 0, so x = 4 or x = -4.", "x can't be negative here."],
      bn: ["x² = 16 তাই x = 4, একটি মূল।", "(x - 4)(x + 4) = 0, তাই x = 4 বা -4।", "x ঋণাত্মক হবে না।"],
      banglish: ["x² = 16 tai x = 4, ekta root.", "(x - 4)(x + 4) = 0, tai x = 4 ba -4.", "x negative hobe na."],
    },
  },
  {
    id: "quad_3",
    topic: "Quadratic Equations",
    misconceptionId: "quadratic_missing_root",
    promptEn: "Solve for all real values of x: x² = 49",
    promptBn: "x-এর সব বাস্তব মান বের করো: x² = 49",
    acceptedAnswers: ["7,-7"],
    canonicalAnswer: "7, -7",
    commonTrapAnswers: ["7"],
    hintEn: "Ask: which numbers squared give 49? There are two.",
    hintBn: "কোন কোন সংখ্যার বর্গ ৪৯? এমন দুটি সংখ্যা আছে।",
    reasoningChips: {
      en: ["Square root of 49 is 7, so x = 7.", "7² = 49 and (-7)² = 49, so x = ±7.", "There is only one answer, 7."],
      bn: ["৪৯ এর বর্গমূল ৭, শুধু ধনাত্মক মান।", "7² = 49 এবং (-7)² = 49, তাই x = ±7।", "একটাই মূল, ৭।"],
      banglish: ["49 er root 7, ektai uttor.", "7² = 49 ar (-7)² = 49, tai x = ±7.", "ekta answer, 7."],
    },
  },

  // Trigonometry
  {
    id: "trig_1",
    topic: "Trigonometry",
    misconceptionId: "trig_ratio_swap",
    promptEn: "What is the exact value of sin(30°)? (write as fraction, e.g. 1/2)",
    promptBn: "sin(30°)-এর সঠিক মান কত? (ভগ্নাংশে লেখো, যেমন 1/2)",
    acceptedAnswers: ["1/2", "0.5"],
    canonicalAnswer: "1/2",
    commonTrapAnswers: ["√3/2", "sqrt(3)/2", "root3/2"],
    hintEn: "sin(30°) = 1/2 while cos(30°) = √3/2.",
    hintBn: "sin(30°) = 1/2 আর cos(30°) = √3/2।",
    reasoningChips: {
      en: ["Thought sin 30 is root 3 by 2.", "sin rises from 0 to 1, so sin 30° = 1/2.", "I mixed up sin and cos."],
      bn: ["ভেবেছিলাম sin 30 = √3/2।", "sin 0 থেকে 1 পর্যন্ত বাড়ে, তাই sin 30° = 1/2।", "sin আর cos গুলিয়ে ফেলেছি।"],
      banglish: ["bhebechilam sin 30 = root 3 by 2.", "sin 0 theke 1 e bare, tai sin 30° = 1/2.", "sin cos guliye felechi."],
    },
  },
  {
    id: "trig_2",
    topic: "Trigonometry",
    misconceptionId: "trig_ratio_swap",
    promptEn: "What is the exact value of 2 × sin(30°) + cos(60°)? (write fraction or decimal)",
    promptBn: "মান বের করো: 2 × sin(30°) + cos(60°) (ভগ্নাংশ বা দশমিকে লেখো)",
    acceptedAnswers: ["3/2", "1.5"],
    canonicalAnswer: "3/2",
    commonTrapAnswers: ["√3", "sqrt(3)", "√3+1/2"],
    hintEn: "Both sin(30°) and cos(60°) equal 1/2.",
    hintBn: "sin(30°) এবং cos(60°) উভয়েরই মান 1/2।",
    reasoningChips: {
      en: ["Swapped sin and cos: used √3/2 for sin 30.", "sin 30° = 1/2 and cos 60° = 1/2, so 1 + 1/2 = 3/2.", "Thought cos 60 is root 3 by 2."],
      bn: ["sin আর cos এর মান উল্টে ফেলেছি।", "sin 30° = 1/2 এবং cos 60° = 1/2, তাই 3/2।", "ভেবেছিলাম cos 60 = √3/2।"],
      banglish: ["sin cos ulte felechi.", "sin 30° = 1/2 ar cos 60° = 1/2, tai 3/2.", "bhebechilam cos 60 = root 3 by 2."],
    },
  },
  {
    id: "trig_3",
    topic: "Trigonometry",
    misconceptionId: "trig_ratio_swap",
    promptEn: "What is the exact value of sin(60°)? (e.g. √3/2 or 1/2)",
    promptBn: "sin(60°)-এর সঠিক মান কত? (যেমন √3/2 বা 1/2)",
    acceptedAnswers: ["√3/2", "sqrt(3)/2", "root3/2"],
    canonicalAnswer: "√3/2",
    commonTrapAnswers: ["1/2", "0.5"],
    hintEn: "sin(60°) = cos(30°) = √3/2; sin(30°) = cos(60°) = 1/2.",
    hintBn: "sin(60°) = cos(30°) = √3/2; আর sin(30°) = cos(60°) = 1/2।",
    reasoningChips: {
      en: ["I thought sin 60 is 1/2.", "sin 60° = cos 30° = √3/2.", "Mixed up sin and cos for 60°."],
      bn: ["ভেবেছিলাম sin 60 = 1/2, sin আর cos গুলিয়ে ফেলেছি।", "sin 60° = cos 30° = √3/2।", "লম্ব আর ভূমি উল্টে ফেলেছি।"],
      banglish: ["sin 60 = 1/2 bhebechilam, guliye felechi.", "sin 60° = cos 30° = root 3 by 2.", "lombo ar bhumi ulte felechi."],
    },
  },

  // Algebraic identities: (a ± b)²
  {
    id: "iden_1",
    topic: "Algebraic Identities",
    misconceptionId: "bracket_expansion_power",
    promptEn: "Expand: (a - b)²",
    promptBn: "বিস্তার করো: (a - b)²",
    acceptedAnswers: ["a²-2ab+b²"],
    canonicalAnswer: "a² - 2ab + b²",
    commonTrapAnswers: ["a²-b²", "a²+b²"],
    hintEn: "(a - b)² = (a - b)(a - b). Multiply all four pairs.",
    hintBn: "(a - b)² = (a - b)(a - b)। চারটি জোড়াই গুণ করো।",
    reasoningChips: {
      en: ["I squared each term: a² and b², so a² - b².", "(a - b)(a - b) = a² - ab - ab + b² = a² - 2ab + b².", "There is no middle term."],
      bn: ["প্রতিটি পদের বর্গ করেছি, তাই a² - b²।", "(a - b)(a - b) = a² - 2ab + b²।", "মাঝের পদ লাগে না ভেবেছি।"],
      banglish: ["duto borgo korechi, tai a² - b².", "(a - b)(a - b) = a² - 2ab + b².", "2ab bhule gechi."],
    },
  },
  {
    id: "iden_2",
    topic: "Algebraic Identities",
    misconceptionId: "bracket_expansion_power",
    promptEn: "Expand: (x + 3)²",
    promptBn: "বিস্তার করো: (x + 3)²",
    acceptedAnswers: ["x²+6x+9"],
    canonicalAnswer: "x² + 6x + 9",
    commonTrapAnswers: ["x²+9", "x²+3²"],
    hintEn: "Middle term is 2 × x × 3 = 6x.",
    hintBn: "মাঝের পদ = 2 × x × 3 = 6x।",
    reasoningChips: {
      en: ["Square of x is x² and square of 3 is 9, so x² + 9.", "(x + 3)² = x² + 2·x·3 + 9 = x² + 6x + 9.", "Forgot the 2ab term."],
      bn: ["x এর বর্গ x² আর ৩ এর বর্গ ৯, তাই x² + 9।", "(x + 3)² = x² + 6x + 9, মাঝের পদ 2·x·3।", "2ab বাদ দিয়েছি।"],
      banglish: ["x er borgo x² ar 3 er borgo 9, alada alada borgo.", "(x + 3)² = x² + 6x + 9, majher pod 2·x·3.", "2ab baad diyechi."],
    },
  },
  {
    id: "iden_3",
    topic: "Algebraic Identities",
    misconceptionId: "bracket_expansion_power",
    promptEn: "Expand: (2y - 5)²",
    promptBn: "বিস্তার করো: (2y - 5)²",
    acceptedAnswers: ["4y²-20y+25"],
    canonicalAnswer: "4y² - 20y + 25",
    commonTrapAnswers: ["4y²-25", "4y²+25", "2y²-25"],
    hintEn: "Use a² - 2ab + b² with a = 2y, b = 5: middle term 2 × 2y × 5 = 20y.",
    hintBn: "a = 2y, b = 5 নিয়ে a² - 2ab + b²: মাঝের পদ 2 × 2y × 5 = 20y।",
    reasoningChips: {
      en: ["Squared both terms: 4y² - 25.", "a = 2y, b = 5: 4y² - 20y + 25.", "No middle term needed for a square."],
      bn: ["দুটো পদের আলাদা বর্গ করেছি: 4y² - 25।", "a = 2y, b = 5: 4y² - 20y + 25।", "মাঝের পদ বাদ দিয়েছি।"],
      banglish: ["prottek tar borgo: 4y² - 25.", "a = 2y, b = 5: 4y² - 20y + 25.", "majher term lage na bhebechi."],
    },
  },
];

const squashAnswer = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/** YYYY-MM-DD, `days` before `date`. */
export function shiftDate(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`);
  return new Date(t - days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * The cohort's historical records. Misconception state is DERIVED by replaying
 * each history with the store's mastery rules (wrong = active, streak 0; right on
 * an active trap = streak + 1; 2 = mastered), so every streak is backed by attempts.
 * Attempt ids are stable: `seed-<studentId>-<n>` (Geniffy externalId `attempt:seed-<id>-<n>`).
 */
export function createInitialStudents(referenceDate: string = COHORT_REFERENCE_DATE): Record<string, StudentRecord> {
  const out: Record<string, StudentRecord> = {};
  for (const seed of COHORT) {
    const rows = [...seed.history].sort((a, b) => b[0] - a[0]); // oldest first
    const attempts: AttemptRecord[] = rows.map(([daysAgo, questionId, answer, reasoning], i) => {
      const q = findQuestion(questionId);
      if (!q) throw new Error(`cohort seed: unknown question ${questionId}`);
      const correct = [...q.acceptedAnswers, q.canonicalAnswer].some((a) => squashAnswer(a) === squashAnswer(answer));
      return {
        id: `seed-${seed.id}-${i + 1}`,
        date: shiftDate(referenceDate, daysAgo),
        topic: q.topic,
        questionId,
        questionText: q.promptEn,
        studentAnswer: answer,
        reasoning,
        correct,
        diagnosedMisconceptionId: correct ? null : q.misconceptionId,
      };
    });

    const misconceptions: StudentRecord["misconceptions"] = {};
    for (const a of attempts) {
      const tag = findQuestion(a.questionId)!.misconceptionId;
      const m = misconceptions[tag];
      if (!a.correct) {
        const wrongs = attempts.filter((x) => x.diagnosedMisconceptionId === tag && x.date <= a.date);
        misconceptions[tag] = {
          misconceptionId: tag,
          status: "active",
          streak: 0,
          wrongCount: wrongs.length,
          lastReasoning: a.reasoning,
          firstSeenDate: m?.firstSeenDate ?? a.date,
          lastUpdatedDate: a.date,
        };
        a.masteryAction = "flagged";
      } else if (m && m.status === "active") {
        m.streak += 1;
        m.lastUpdatedDate = a.date;
        if (m.streak >= 2) {
          m.status = "mastered";
          m.masteredDate = a.date;
          a.masteryAction = "retired_mastered";
        } else {
          a.masteryAction = "progress";
        }
      } else {
        a.masteryAction = "general_correct";
      }
    }

    out[seed.id] = {
      id: seed.id,
      name: seed.name,
      exam: seed.exam,
      batchId: BATCH_ID,
      language: seed.language,
      misconceptions,
      attempts,
    };
  }
  return out;
}
