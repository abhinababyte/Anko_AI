/**
 * WBJEE (Class XI + XII) traps and questions.
 * Anchor items come from the WBJEE 2025 papers in `Questions & Syllabus/WBJEE Questions/`
 * (Mathematics M-2025; Physics & Chemistry PC-2025), plus WBJEE-style variants.
 */
import { mcq, misconception, written } from "./builders.js";
import type { MisconceptionDef, QuestionItem } from "./types.js";

const WB = "WBJEE 2025";
const STYLE = "WBJEE · PYQ-style";

// ---------------------------------------------------------------------------
// Mathematics — counting relations (WBJEE 2025 Maths Q1)
// ---------------------------------------------------------------------------

const relation_count = misconception({
  id: "relation_count",
  examId: "wbjee",
  subjectId: "mathematics",
  chapterId: "wm_algebra",
  topic: "Counting Relations",
  topicBn: "সম্বন্ধ গণনা",
  titleEn: "Counting relations with the wrong number of free pairs",
  titleBn: "ভুল সংখ্যক মুক্ত জোড় নিয়ে সম্বন্ধ গোনা",
  explanationEn:
    "Uses 2ⁿ or 2^(n²) for every question. All relations on an n-set: 2^(n²); reflexive ones fix the n diagonal pairs, leaving 2^(n² − n) = 2^(n(n−1)).",
  explanationBn:
    "সব প্রশ্নে 2ⁿ বা 2^(n²) বসানো। n পদের সেটে মোট সম্বন্ধ 2^(n²); স্বসম সম্বন্ধে n-টি কর্ণ-জোড় বাধ্যতামূলক, তাই 2^(n² − n) = 2^(n(n−1))।",
  remedyEn: "Count ordered pairs in A × A (n²). Each pair is in or out → 2^(pairs). Remove the pairs a condition forces: reflexive fixes the n diagonal pairs.",
  remedyBn: "A × A-তে ক্রমজোড় গোনো (n²)। প্রতিটি জোড় থাকতে পারে বা না-ও → 2^(জোড় সংখ্যা)। শর্তে বাধ্যতামূলক জোড় বাদ দাও: স্বসমে n-টি কর্ণ-জোড়।",
  reasoningKeywords: {
    en: ["all relations formula", "2 to the n squared", "forgot the diagonal", "used 2 to the n", "number of elements as pairs"],
    bn: ["কর্ণ জোড় বাদ দিইনি", "সব সম্বন্ধের সূত্র", "2^n বসিয়েছি"],
    banglish: ["diagonal jora bad dini", "sob relation er formula", "2 to the n boshiyechi"],
  },
  topicKeywords: ["relation", "reflexive", "symmetric", "ordered pair", "সম্বন্ধ", "স্বসম", "ক্রমজোড়", "sombondho"],
});

const MATH_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "rel_1",
    misconception: relation_count,
    examSourceBadge: `${WB} · Mathematics Q1`,
    promptEn: "The number of reflexive relations on a set A of n elements is equal to",
    promptBn: "n সংখ্যক পদসংখ্যাবিশিষ্ট সেটের স্বসম সম্বন্ধ-এর সংখ্যা হল",
    options: [
      ["A", "2^(n^2)", "2^(n²)", "2^(n²)"],
      ["B", "n^2", "n²", "n²"],
      ["C", "2^(n(n-1))", "2^(n(n−1))", "2^(n(n−1))"],
      ["D", "n^2-n", "n² − n", "n² − n"],
    ],
    correct: "C",
    traps: ["A"],
    alsoAccept: ["2^(n^2-n)"],
    hintEn: "A × A has n² pairs; reflexivity forces the n pairs (a, a), leaving n² − n free pairs.",
    hintBn: "A × A-তে n²-টি জোড়; স্বসমতার জন্য n-টি (a, a) জোড় বাধ্যতামূলক, বাকি n² − n মুক্ত।",
    reasoningChips: {
      en: ["Used the all relations formula, 2 to the n squared.", "The n diagonal pairs are fixed, so 2^(n² − n) = 2^(n(n−1)).", "Forgot the diagonal."],
      bn: ["সব সম্বন্ধের সূত্র 2^(n²) বসিয়েছি।", "n-টি কর্ণ-জোড় বাধ্যতামূলক, তাই 2^(n(n−1))।", "কর্ণ জোড় বাদ দিইনি।"],
      banglish: ["sob relation er formula 2^(n²) boshiyechi.", "n ta diagonal jora fixed, tai 2^(n(n−1)).", "diagonal jora bad dini."],
    },
  }),
  written({
    id: "rel_2",
    misconception: relation_count,
    examSourceBadge: `${STYLE} · Algebra (Relations)`,
    promptEn: "How many relations can be defined on a set with 3 elements?",
    promptBn: "3টি পদবিশিষ্ট একটি সেটে কতগুলি সম্বন্ধ সংজ্ঞায়িত করা যায়?",
    canonicalAnswer: "512",
    acceptedAnswers: ["2^9"],
    commonTrapAnswers: ["8", "9", "64"],
    hintEn: "A × A has 3² = 9 ordered pairs; any subset is a relation → 2⁹.",
    hintBn: "A × A-তে 3² = 9টি ক্রমজোড়; যেকোনো উপসেটই একটি সম্বন্ধ → 2⁹।",
    reasoningChips: {
      en: ["Used 2 to the n: 2³ = 8.", "9 ordered pairs, so 2⁹ = 512 relations.", "Number of elements as pairs: 9."],
      bn: ["2^n বসিয়েছি: 2³ = 8।", "9টি ক্রমজোড়, তাই 2⁹ = 512।", "পদসংখ্যাকেই জোড় ধরেছি: 9।"],
      banglish: ["2 to the n boshiyechi: 8.", "9 ta ordered pair, tai 2⁹ = 512.", "element sonkhya-i jora dhorechi."],
    },
  }),
  written({
    id: "rel_3",
    misconception: relation_count,
    examSourceBadge: `${STYLE} · Algebra (Relations)`,
    promptEn: "How many reflexive relations are there on a set with 3 elements?",
    promptBn: "3টি পদবিশিষ্ট সেটে কতগুলি স্বসম সম্বন্ধ আছে?",
    canonicalAnswer: "64",
    acceptedAnswers: ["2^6"],
    commonTrapAnswers: ["512", "8", "6"],
    hintEn: "9 pairs, 3 diagonal pairs forced → 2^(9 − 3) = 2⁶.",
    hintBn: "9টি জোড়, 3টি কর্ণ-জোড় বাধ্যতামূলক → 2^(9 − 3) = 2⁶।",
    reasoningChips: {
      en: ["All relations formula: 2⁹ = 512.", "Diagonal 3 pairs fixed, 6 free: 2⁶ = 64.", "Forgot the diagonal, so 512."],
      bn: ["সব সম্বন্ধের সূত্র: 2⁹ = 512।", "3টি কর্ণ-জোড় বাধ্যতামূলক, 6টি মুক্ত: 2⁶ = 64।", "কর্ণ জোড় বাদ দিইনি, তাই 512।"],
      banglish: ["sob relation er formula: 512.", "3 ta diagonal fixed, 6 ta free: 64.", "diagonal jora bad dini, tai 512."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Physics — RMS vs peak in AC (WBJEE 2025 Physics Q1)
// ---------------------------------------------------------------------------

const rms_vs_peak = misconception({
  id: "rms_vs_peak",
  examId: "wbjee",
  subjectId: "physics",
  chapterId: "wp_emi_ac",
  topic: "Alternating Current",
  topicBn: "পরিবর্তী প্রবাহ",
  titleEn: "Reading the RMS rating of AC as its peak value (or using f instead of ω)",
  titleBn: "AC-র RMS মানকে শীর্ষমান ভাবা (বা ω-র বদলে f বসানো)",
  explanationEn:
    "Writes a 220 V, 50 Hz supply as 220 cos(100πt) or 220√2 cos(50t). Mains ratings are RMS values: V₀ = √2 × V_rms, and ω = 2πf.",
  explanationBn:
    "220 V, 50 Hz সরবরাহকে 220 cos(100πt) বা 220√2 cos(50t) লেখা। ঘরোয়া সরবরাহের মান RMS: V₀ = √2 × V_rms, এবং ω = 2πf।",
  remedyEn: "Peak = √2 × RMS (230 V → 325 V); RMS = peak/√2. Angular frequency ω = 2πf (50 Hz → 100π rad/s).",
  remedyBn: "শীর্ষমান = √2 × RMS (230 V → 325 V); RMS = শীর্ষমান/√2। কৌণিক কম্পাঙ্ক ω = 2πf (50 Hz → 100π rad/s)।",
  reasoningKeywords: {
    en: ["220 is the peak", "rated value is the peak", "used f in the cosine", "50t", "forgot root 2", "no root 2"],
    bn: ["220-ই শীর্ষমান", "√2 ভুলে", "ω-র বদলে f", "রেটেড মানই শীর্ষমান"],
    banglish: ["220 i peak", "root 2 bhule", "omega r bodole f", "rated value-i peak"],
  },
  topicKeywords: ["rms", "peak value", "alternating current", "ac supply", "mains", "পরিবর্তী প্রবাহ", "শীর্ষমান"],
});

const PHYSICS_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "ac_1",
    misconception: rms_vs_peak,
    examSourceBadge: `${WB} · Physics Q1`,
    promptEn: "For a domestic AC supply of 220 V at 50 cycles per second, the potential difference between the terminals of a two-pin electric outlet in a room is given by",
    promptBn: "220 V এবং 50 সাইকেলস প্রতি সেকেন্ডে সম্পন্ন ঘরোয়া এ.সি. সরবরাহের ক্ষেত্রে একটি ঘরের ইলেকট্রিক আউটলেটের দুটি পিনের মধ্যে বিভব পার্থক্য হবে",
    options: [
      ["A", "220√2cos(100πt)", "V(t) = 220√2 cos(100πt)", "V(t) = 220√2 cos(100πt)"],
      ["B", "220sin(50t)", "V(t) = 220 sin(50t)", "V(t) = 220 sin(50t)"],
      ["C", "220cos(100πt)", "V(t) = 220 cos(100πt)", "V(t) = 220 cos(100πt)"],
      ["D", "220√2cos(50t)", "V(t) = 220√2 cos(50t)", "V(t) = 220√2 cos(50t)"],
    ],
    correct: "A",
    traps: ["C", "D"],
    hintEn: "220 V is the RMS value, so the peak is 220√2 V; ω = 2π × 50 = 100π rad/s.",
    hintBn: "220 V হল RMS মান, তাই শীর্ষমান 220√2 V; ω = 2π × 50 = 100π rad/s।",
    reasoningChips: {
      en: ["220 is the peak, so 220 cos(100πt).", "220 V is RMS: peak 220√2, ω = 2π·50 = 100π.", "Used f in the cosine: 50t."],
      bn: ["220-ই শীর্ষমান, তাই 220 cos(100πt)।", "220 V হল RMS: শীর্ষমান 220√2, ω = 100π।", "ω-র বদলে f বসিয়েছি: 50t।"],
      banglish: ["220 i peak, tai 220 cos(100πt).", "220 V RMS: peak 220√2, ω = 100π.", "omega r bodole f boshiyechi: 50t."],
    },
  }),
  written({
    id: "ac_2",
    misconception: rms_vs_peak,
    examSourceBadge: `${STYLE} · Alternating Current`,
    promptEn: "Household mains is rated 230 V (RMS). What is its peak voltage, to the nearest volt?",
    promptBn: "ঘরোয়া সরবরাহের মান 230 V (RMS)। নিকটতম ভোল্টে এর শীর্ষ বিভব কত?",
    canonicalAnswer: "325",
    acceptedAnswers: ["325 V", "325.3", "230√2"],
    commonTrapAnswers: ["230", "163", "162.6"],
    hintEn: "V₀ = √2 × 230 ≈ 1.414 × 230.",
    hintBn: "V₀ = √2 × 230 ≈ 1.414 × 230।",
    reasoningChips: {
      en: ["Rated value is the peak: 230 V.", "Peak = √2 × 230 ≈ 325 V.", "Divided by root 2 instead: 163 V."],
      bn: ["রেটেড মানই শীর্ষমান: 230 V।", "শীর্ষমান = √2 × 230 ≈ 325 V।", "√2 দিয়ে ভাগ করেছি: 163 V।"],
      banglish: ["rated value-i peak: 230.", "peak = √2 × 230 ≈ 325 V.", "root 2 diye bhag korechi: 163."],
    },
  }),
  written({
    id: "ac_3",
    misconception: rms_vs_peak,
    examSourceBadge: `${STYLE} · Alternating Current`,
    promptEn: "An alternating current is i = 10 sin(100πt) A. What is its RMS value in amperes (2 decimal places)?",
    promptBn: "একটি পরিবর্তী প্রবাহ i = 10 sin(100πt) A। এর RMS মান কত অ্যাম্পিয়ার (দুই দশমিক স্থান পর্যন্ত)?",
    canonicalAnswer: "7.07",
    acceptedAnswers: ["7.07 A", "5√2", "7.1"],
    commonTrapAnswers: ["10", "14.14", "5"],
    hintEn: "I_rms = I₀/√2 = 10/√2 = 5√2 ≈ 7.07 A.",
    hintBn: "I_rms = I₀/√2 = 10/√2 = 5√2 ≈ 7.07 A।",
    reasoningChips: {
      en: ["The amplitude 10 is the RMS value, no root 2.", "I_rms = 10/√2 ≈ 7.07 A.", "Multiplied by root 2: 14.14 A."],
      bn: ["10-ই RMS — √2 ভুলে গেছি।", "I_rms = 10/√2 ≈ 7.07 A।", "√2 দিয়ে গুণ করেছি: 14.14 A।"],
      banglish: ["10 i RMS, root 2 bhule.", "I_rms = 10/√2 ≈ 7.07 A.", "root 2 diye gun korechi: 14.14."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Chemistry — atoms per unit cell (WBJEE 2025 Chemistry Q45)
// ---------------------------------------------------------------------------

const unit_cell_sharing = misconception({
  id: "unit_cell_sharing",
  examId: "wbjee",
  subjectId: "chemistry",
  chapterId: "wc_solid_state",
  topic: "Unit Cell Counting",
  topicBn: "একক কোশে পরমাণু গণনা",
  titleEn: "Counting unit-cell atoms without the sharing fractions",
  titleBn: "ভাগাভাগির ভগ্নাংশ ছাড়া একক কোশের পরমাণু গোনা",
  explanationEn: "Counts every lattice point as a whole atom (8 corners + 6 faces = 14 for fcc), ignoring that corners, edges and faces are shared with neighbouring cells.",
  explanationBn: "প্রতিটি জালক বিন্দুকে পুরো পরমাণু ধরা (fcc-তে 8 কোণ + 6 তল = 14), যদিও কোণ, ধার ও তল পাশের কোশের সঙ্গে ভাগ হয়।",
  remedyEn: "Corner = 1/8, edge centre = 1/4, face centre = 1/2, body centre = 1. fcc: 8 × 1/8 + 6 × 1/2 = 4; bcc: 8 × 1/8 + 1 = 2.",
  remedyBn: "কোণ = 1/8, ধারের মধ্যবিন্দু = 1/4, তলকেন্দ্র = 1/2, দেহকেন্দ্র = 1। fcc: 8 × 1/8 + 6 × 1/2 = 4; bcc: 8 × 1/8 + 1 = 2।",
  reasoningKeywords: {
    en: ["counted every atom fully", "8 corners plus 6 faces", "8 plus 1", "12 edges so 12", "no sharing", "whole atoms", "one of each type"],
    bn: ["ভাগাভাগি ধরিনি", "প্রতিটি পরমাণু পুরো", "৮ কোণ আর ৬ তল", "৮ কোণ আর ১ কেন্দ্র"],
    banglish: ["bhagabhagi dhorini", "prottek atom puro", "8 kon ar 6 tol"],
  },
  topicKeywords: ["unit cell", "fcc", "bcc", "lattice", "crystal", "solid state", "একক কোশ", "কেলাস"],
});

const CHEM_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "uc_1",
    misconception: unit_cell_sharing,
    examSourceBadge: `${WB} · Chemistry Q45`,
    promptEn:
      "If three elements A, B, C crystallise in a cubic solid lattice with B atoms at the cubic centres, C atoms at the centre of edges and A atoms at the corners, then the formula of the compound is",
    promptBn:
      "যদি A, B, C তিনটি মৌল ঘনকীয় কঠিন ল্যাটিসে কেলাসিত হয়ে B পরমাণুগুলি ঘনকের কেন্দ্রে, C পরমাণুগুলি প্রান্তের মাঝখানে এবং A পরমাণুগুলি কোণে থাকে, তবে যৌগটির সংকেত হবে",
    options: [
      ["A", "AB3C", "AB₃C", "AB₃C"],
      ["B", "A3BC", "A₃BC", "A₃BC"],
      ["C", "ABC3", "ABC₃", "ABC₃"],
      ["D", "ABC", "ABC", "ABC"],
    ],
    correct: "C",
    traps: ["A", "D"],
    alsoAccept: ["ABC₃"],
    hintEn: "A: 8 × 1/8 = 1; B: 1 (body centre); C: 12 × 1/4 = 3 → ABC₃.",
    hintBn: "A: 8 × 1/8 = 1; B: 1 (দেহকেন্দ্র); C: 12 × 1/4 = 3 → ABC₃।",
    reasoningChips: {
      en: ["One of each type, so ABC.", "A = 8 × 1/8 = 1, B = 1, C = 12 × 1/4 = 3: ABC₃.", "Counted every atom fully and mixed the positions."],
      bn: ["প্রতিটি এক করে, তাই ABC — ভাগাভাগি ধরিনি।", "A = 1, B = 1, C = 12 × 1/4 = 3: ABC₃।", "প্রতিটি পরমাণু পুরো ধরেছি।"],
      banglish: ["prottek ta ekta kore, bhagabhagi dhorini.", "A = 1, B = 1, C = 3: ABC₃.", "prottek atom puro dhorechi."],
    },
  }),
  written({
    id: "uc_2",
    misconception: unit_cell_sharing,
    examSourceBadge: `${STYLE} · Solid State`,
    promptEn: "How many atoms belong to one face-centred cubic (fcc) unit cell?",
    promptBn: "একটি তলকেন্দ্রিক ঘনকীয় (fcc) একক কোশে কতগুলি পরমাণু থাকে?",
    canonicalAnswer: "4",
    acceptedAnswers: ["four"],
    commonTrapAnswers: ["14", "8", "6"],
    hintEn: "8 corners × 1/8 + 6 faces × 1/2 = 1 + 3.",
    hintBn: "8 কোণ × 1/8 + 6 তল × 1/2 = 1 + 3।",
    reasoningChips: {
      en: ["8 corners plus 6 faces = 14.", "8 × 1/8 + 6 × 1/2 = 4.", "No sharing, whole atoms: 14."],
      bn: ["৮ কোণ আর ৬ তল = 14।", "8 × 1/8 + 6 × 1/2 = 4।", "ভাগাভাগি ধরিনি: 14।"],
      banglish: ["8 kon ar 6 tol = 14.", "8 × 1/8 + 6 × 1/2 = 4.", "bhagabhagi dhorini: 14."],
    },
  }),
  written({
    id: "uc_3",
    misconception: unit_cell_sharing,
    examSourceBadge: `${STYLE} · Solid State`,
    promptEn: "How many atoms belong to one body-centred cubic (bcc) unit cell?",
    promptBn: "একটি দেহকেন্দ্রিক ঘনকীয় (bcc) একক কোশে কতগুলি পরমাণু থাকে?",
    canonicalAnswer: "2",
    acceptedAnswers: ["two"],
    commonTrapAnswers: ["9", "8"],
    hintEn: "8 corners × 1/8 + 1 body centre = 2.",
    hintBn: "8 কোণ × 1/8 + 1 দেহকেন্দ্র = 2।",
    reasoningChips: {
      en: ["8 plus 1 = 9 atoms.", "8 × 1/8 + 1 = 2.", "Counted every atom fully: 9."],
      bn: ["৮ কোণ আর ১ কেন্দ্র = 9।", "8 × 1/8 + 1 = 2।", "প্রতিটি পরমাণু পুরো ধরেছি: 9।"],
      banglish: ["8 plus 1 = 9.", "8 × 1/8 + 1 = 2.", "prottek atom puro: 9."],
    },
  }),
];

export const WBJEE_MISCONCEPTIONS: MisconceptionDef[] = [relation_count, rms_vs_peak, unit_cell_sharing];
export const WBJEE_QUESTIONS: QuestionItem[] = [...MATH_QUESTIONS, ...PHYSICS_QUESTIONS, ...CHEM_QUESTIONS];
