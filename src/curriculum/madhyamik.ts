/**
 * Madhyamik (WBBSE, Class X) traps and questions.
 *
 * Past-paper items cite their source question from `Questions & Syllabus/` (WBBSE
 * Madhyamik 2019 papers). The 5 core maths traps keep their original ids, answers and
 * keywords (Arjun's 4-step demo and the deterministic grader depend on them); their
 * questions are board-style items on the Class X chapters they belong to.
 */
import { mcq, misconception, written } from "./builders.js";
import type { MisconceptionDef, QuestionItem } from "./types.js";

const MP = "WBBSE Madhyamik 2019";
const BOARD = "WBBSE Madhyamik · Board-style";

// ---------------------------------------------------------------------------
// Mathematics: the 5 original traps (ids, keywords and remedies unchanged)
// ---------------------------------------------------------------------------

const adding_denominators = misconception({
  id: "adding_denominators",
  examId: "madhyamik",
  subjectId: "mathematics",
  chapterId: "m_ratio",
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
    bn: ["হর যোগ", "হরগুলো যোগ", "হর দুটো যোগ", "হরে হর", "লবে লব", "নিচের সংখ্যা যোগ", "হর ২ আর ৩ যোগ"],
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
});

const sign_distribution = misconception({
  id: "sign_distribution",
  examId: "madhyamik",
  subjectId: "mathematics",
  chapterId: "m_quadratic",
  topic: "Algebraic Signs",
  topicBn: "বীজগাণিতিক চিহ্ন (Algebra)",
  titleEn: "Forgetting to flip inner sign after minus bracket",
  titleBn: "ঋণাত্মক চিহ্নের পর বন্ধনীর ভেতরের চিহ্ন না বদলানো",
  explanationEn: "Keeps the inner sign unchanged when expanding -(a - b), writing -a - b instead of -a + b.",
  explanationBn: "-(a - b) ভাঙার সময় ভেতরের চিহ্ন বদলাতে ভুলে গিয়ে -a - b লিখে ফেলা, যেখানে সঠিক উত্তর -a + b।",
  remedyEn: "Multiply every term inside the bracket by -1: minus times minus becomes plus.",
  remedyBn: "বন্ধনীর ভেতরের প্রতিটি পদকে -1 দিয়ে গুণ করো: মাইনাসে মাইনাসে প্লাস হয়।",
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
      "as minus when removing",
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
});

const quadratic_missing_root = misconception({
  id: "quadratic_missing_root",
  examId: "madhyamik",
  subjectId: "mathematics",
  chapterId: "m_quadratic",
  topic: "Quadratic Equations",
  topicBn: "দ্বিঘাত সমীকরণ (Quadratics)",
  titleEn: "Dropping the negative root when solving x² = k",
  titleBn: "x² = k সমাধানে ঋণাত্মক মূল (±) বাদ দেওয়া",
  explanationEn: "Reports only the positive square root (e.g. x = 5 for x² = 25) and misses x = -5.",
  explanationBn: "x² = 25 থেকে শুধু ধনাত্মক বর্গমূল x = 5 লেখা এবং x = -5 বাদ দিয়ে দেওয়া।",
  remedyEn: "Check both positive and negative values: both (+a)² and (-a)² equal a².",
  remedyBn: "সবসময় ধনাত্মক ও ঋণাত্মক দুটি মানই যাচাই করো, কারণ (-a)²-ও +a² হয়।",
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
    banglish: ["ektai root", "ekta root", "root ekta", "ektai uttor", "ekta answer", "shudhu positive", "negative hoy na", "negative hobe na"],
  },
  topicKeywords: ["quadratic", "root", "x²", "x^2", "square root", "দ্বিঘাত", "বীজ", "মূল", "dighat", "dwighat", "somikoron", "mool", "bij"],
});

const trig_ratio_swap = misconception({
  id: "trig_ratio_swap",
  examId: "madhyamik",
  subjectId: "mathematics",
  chapterId: "m_trig",
  topic: "Trigonometry",
  topicBn: "ত্রিকোণমিতি (Trigonometry)",
  titleEn: "Swapping sin θ and cos θ standard values",
  titleBn: "sin θ এবং cos θ-এর মান গুলিয়ে ফেলা",
  explanationEn: "Confuses sin 30° (1/2) with cos 30° (√3/2) or mixes up opposite vs adjacent sides.",
  explanationBn: "sin 30° (1/2) এবং cos 30° (√3/2)-এর মান কিংবা লম্ব ও ভূমির অনুপাত উল্টে ফেলা।",
  remedyEn: "Anchor sin 0° = 0 and sin 30° = 1/2 (sin grows from 0 to 1 as angle rises from 0° to 90°).",
  remedyBn: "মনে রাখো sin 0° = 0 থেকে sin 90° = 1 পর্যন্ত বাড়ে, তাই sin 30° = 1/2 এবং cos 30° = √3/2।",
  reasoningKeywords: {
    en: [
      "sin 30 is root 3",
      "sin 30 = root 3",
      "thought sin 30 was root 3",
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
});

const bracket_expansion_power = misconception({
  id: "bracket_expansion_power",
  examId: "madhyamik",
  subjectId: "mathematics",
  chapterId: "m_surd",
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
      "and square of 3 is 9",
      "so x² + 9",
    ],
    bn: ["2ab বাদ", "2ab ভুলে", "মাঝের পদ বাদ", "মাঝের পদ লাগে না", "মাঝের পদ ভুলে", "প্রতিটি পদের বর্গ", "দুটো পদের আলাদা বর্গ", "আলাদা আলাদা বর্গ", "আর ৩ এর বর্গ ৯"],
    banglish: ["2ab bhule", "2ab bad", "2ab baad", "majher pod bad", "majher pod baad", "majher pod lage na", "majher pod bhule", "majher term bad", "majher term bhule", "duto borgo", "dutor borgo", "alada alada borgo", "prottek tar borgo", "shudhu borgo"],
  },
  topicKeywords: ["identity", "identities", "(a+b)", "(a-b)", "2ab", "expand", "অভেদ", "বর্গ", "obhed", "abhed", "borgo", "sutro"],
});

const MATH_QUESTIONS: QuestionItem[] = [
  // Fractions: ids and answers are fixed (Arjun's demo: frac_1 → 5/6, trap 2/5).
  written({
    id: "frac_1",
    misconception: adding_denominators,
    examSourceBadge: `${BOARD} · Ratio & Proportion`,
    promptEn:
      "Two partners put in 1/2 and 1/3 of the capital of a small business. What fraction of the total capital did they put in together? Simplify: 1/2 + 1/3",
    promptBn: "দুই অংশীদার একটি ছোট ব্যবসার মূলধনের 1/2 ও 1/3 অংশ দিলেন। দুজনে মিলে মোট মূলধনের কত অংশ দিলেন? সরল করো: 1/2 + 1/3",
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
      banglish: ["upore 1+1=2 ar nicher duto jog 2+3=5.", "2 ar 3 er LCM 6, tai 3/6 + 2/6 = 5/6.", "lob e lob, hor e hor jog korechi."],
    },
  }),
  written({
    id: "frac_2",
    misconception: adding_denominators,
    examSourceBadge: `${BOARD} · Ratio & Proportion`,
    promptEn:
      "In a class, 1/4 of the students chose football and 1/6 chose cricket. What fraction chose one of the two games? Compute 1/4 + 1/6 in simplest form.",
    promptBn: "একটি শ্রেণির 1/4 অংশ ছাত্রছাত্রী ফুটবল এবং 1/6 অংশ ক্রিকেট বেছে নিল। মোট কত অংশ এই দুটি খেলার একটি বেছে নিল? 1/4 + 1/6 লঘিষ্ঠ আকারে নির্ণয় করো।",
    canonicalAnswer: "5/12",
    acceptedAnswers: ["10/24"],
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
      banglish: ["upore 1+1=2, nicher duto jog 4+6=10, tai 2/10.", "4 ar 6 er LCM 12, tai 3/12 + 2/12 = 5/12.", "hor duto jog kore 2/10 = 1/5 korechi."],
    },
  }),
  written({
    id: "frac_3",
    misconception: adding_denominators,
    examSourceBadge: `${BOARD} · Ratio & Proportion`,
    promptEn: "In one hour pipe A fills 2/3 of a tank and pipe B fills 1/5 of it. What fraction do they fill together in one hour? Solve: 2/3 + 1/5",
    promptBn: "এক ঘণ্টায় A নল একটি চৌবাচ্চার 2/3 অংশ এবং B নল 1/5 অংশ ভরতি করে। একসাথে এক ঘণ্টায় কত অংশ ভরতি হবে? সমাধান করো: 2/3 + 1/5",
    canonicalAnswer: "13/15",
    commonTrapAnswers: ["3/8"],
    hintEn: "LCM of 3 and 5 is 15. Convert both fractions to /15 before adding.",
    hintBn: "৩ ও ৫-এর ল.সা.গু. ১৫। যোগের আগে দুটোকেই /15 আকারে নাও।",
    reasoningChips: {
      en: ["Top 2+1=3 and bottom 3+5=8, so 3/8.", "LCM of 3 and 5 is 15, so 10/15 + 3/15 = 13/15.", "I added the bottom numbers 3 and 5."],
      bn: ["লব ২+১=৩ আর হর ৩+৫=৮, তাই 3/8।", "৩ ও ৫-এর ল.সা.গু. ১৫, তাই 10/15 + 3/15 = 13/15।", "নিচের সংখ্যা যোগ করেছি ৩+৫।"],
      banglish: ["upore 2+1=3 ar hor jog 3+5=8, tai 3/8.", "3 ar 5 er LCM 15, tai 10/15 + 3/15 = 13/15.", "niche niche jog korechi 3+5."],
    },
  }),

  // Algebraic signs
  written({
    id: "alg_1",
    misconception: sign_distribution,
    examSourceBadge: `${BOARD} · Quadratic Equation`,
    promptEn: "Before writing the equation in standard form, simplify: 5x - (2x - 4)",
    promptBn: "সমীকরণটিকে সাধারণ আকারে লেখার আগে সরল করো: 5x - (2x - 4)",
    canonicalAnswer: "3x + 4",
    acceptedAnswers: ["3x+4"],
    commonTrapAnswers: ["3x-4"],
    hintEn: "Distribute the minus sign to BOTH 2x and -4 inside the bracket.",
    hintBn: "বন্ধনীর বাইরের '-' চিহ্ন দিয়ে 2x এবং -4 দুটোকেই গুণ করো।",
    reasoningChips: {
      en: ["I kept the minus on -4, so 5x - 2x - 4 = 3x - 4.", "-(2x - 4) = -2x + 4, so 5x - 2x + 4 = 3x + 4.", "The minus only applies to the first term 2x."],
      bn: ["-4 এর চিহ্ন বদলাইনি, তাই 3x - 4।", "-(2x - 4) = -2x + 4, তাই 3x + 4।", "মাইনাস শুধু প্রথম পদ 2x এর সাথে গুণ করেছি।"],
      banglish: ["bracket khulle sign change kori ni, tai 3x - 4.", "-(2x - 4) = -2x + 4, tai 3x + 4.", "minus shudhu prothom pod 2x er sathe."],
    },
  }),
  written({
    id: "alg_2",
    misconception: sign_distribution,
    examSourceBadge: `${BOARD} · Quadratic Equation`,
    promptEn: "Expand and simplify: 7a - (3a - 5)",
    promptBn: "বন্ধনী তুলে সরল করো: 7a - (3a - 5)",
    canonicalAnswer: "4a + 5",
    acceptedAnswers: ["4a+5"],
    commonTrapAnswers: ["4a-5"],
    hintEn: "Remember: -(-5) becomes +5.",
    hintBn: "মনে রাখো: -(-5) হয়ে যাবে +5।",
    reasoningChips: {
      en: ["I kept the sign of -5 when removing the bracket.", "-(3a - 5) = -3a + 5, so 7a - 3a + 5 = 4a + 5.", "Minus only goes with 3a, so 4a - 5."],
      bn: ["বন্ধনী তোলার সময় -5 এর চিহ্ন একই রেখেছি।", "-(3a - 5) = -3a + 5, তাই 4a + 5।", "মাইনাস শুধু 3a এর সাথে, তাই 4a - 5।"],
      banglish: ["bracket khulle -5 er sign same rekhechi.", "-(3a - 5) = -3a + 5, tai 4a + 5.", "minus shudhu prothom term e, tai 4a - 5."],
    },
  }),
  written({
    id: "alg_3",
    misconception: sign_distribution,
    examSourceBadge: `${BOARD} · Quadratic Equation`,
    promptEn: "Simplify: 9y - (4y - 6)",
    promptBn: "সরল করো: 9y - (4y - 6)",
    canonicalAnswer: "5y + 6",
    acceptedAnswers: ["5y+6"],
    commonTrapAnswers: ["5y-6"],
    hintEn: "Both 4y and -6 get multiplied by -1.",
    hintBn: "4y এবং -6 দুটোকেই -1 দিয়ে গুণ করো।",
    reasoningChips: {
      en: ["I didn't change the sign of -6, so 5y - 6.", "-(4y - 6) = -4y + 6, so 9y - 4y + 6 = 5y + 6.", "Only the first term inside the bracket becomes negative."],
      bn: ["-6 এর চিহ্ন পরিবর্তন করিনি, তাই 5y - 6।", "-(4y - 6) = -4y + 6, তাই 5y + 6।", "শুধু প্রথম পদ ঋণাত্মক হয়।"],
      banglish: ["-6 er sign bodlai ni, tai 5y - 6.", "-(4y - 6) = -4y + 6, tai 5y + 6.", "shudhu prothom pod minus hoy."],
    },
  }),

  // Quadratic equations
  written({
    id: "quad_1",
    misconception: quadratic_missing_root,
    examSourceBadge: `${BOARD} · Quadratic Equation`,
    promptEn: "Solve for all real values of x: x² = 25",
    promptBn: "x-এর সব বাস্তব মান বের করো: x² = 25",
    canonicalAnswer: "5, -5",
    acceptedAnswers: ["5,-5"],
    commonTrapAnswers: ["5"],
    hintEn: "A quadratic equation has two roots: check (-5)² as well as 5².",
    hintBn: "দ্বিঘাত সমীকরণের দুটি বীজ থাকে: (+5)² ও (-5)² দুটোই ২৫ হয়।",
    reasoningChips: {
      en: ["Square root of 25 is 5 so x = 5.", "Both 5² and (-5)² are 25, so x = ±5.", "Only the positive root counts."],
      bn: ["২৫ এর বর্গমূল ৫, তাই x = 5 — একটাই মূল।", "5² ও (-5)² দুটোই ২৫, তাই x = ±5।", "ঋণাত্মক হয় না, শুধু ধনাত্মক।"],
      banglish: ["25 er root 5, ektai root.", "5² ar (-5)² duto-i 25, tai x = ±5.", "negative hoy na, shudhu positive."],
    },
  }),
  written({
    id: "quad_2",
    misconception: quadratic_missing_root,
    examSourceBadge: `${BOARD} · Quadratic Equation`,
    promptEn: "Find all real roots of: x² - 16 = 0",
    promptBn: "সমীকরণের সব মূল নির্ণয় করো: x² - 16 = 0",
    canonicalAnswer: "4, -4",
    acceptedAnswers: ["4,-4"],
    commonTrapAnswers: ["4"],
    hintEn: "Factor as (x - 4)(x + 4) = 0 so you don't drop the negative root.",
    hintBn: "(x - 4)(x + 4) = 0 উৎপাদকে বিশ্লেষণ করলে দুটি মানই পাবে।",
    reasoningChips: {
      en: ["x² = 16 so x = 4, only one root.", "(x - 4)(x + 4) = 0, so x = 4 or x = -4.", "x can't be negative here."],
      bn: ["x² = 16 তাই x = 4, একটি মূল।", "(x - 4)(x + 4) = 0, তাই x = 4 বা -4।", "x ঋণাত্মক হবে না।"],
      banglish: ["x² = 16 tai x = 4, ekta root.", "(x - 4)(x + 4) = 0, tai x = 4 ba -4.", "x negative hobe na."],
    },
  }),
  written({
    id: "quad_3",
    misconception: quadratic_missing_root,
    examSourceBadge: `${BOARD} · Quadratic Equation`,
    promptEn: "Solve for all real values of x: x² = 49",
    promptBn: "x-এর সব বাস্তব মান বের করো: x² = 49",
    canonicalAnswer: "7, -7",
    acceptedAnswers: ["7,-7"],
    commonTrapAnswers: ["7"],
    hintEn: "Ask: which numbers squared give 49? There are two.",
    hintBn: "কোন কোন সংখ্যার বর্গ ৪৯? এমন দুটি সংখ্যা আছে।",
    reasoningChips: {
      en: ["Square root of 49 is 7, so x = 7.", "7² = 49 and (-7)² = 49, so x = ±7.", "There is only one answer, 7."],
      bn: ["৪৯ এর বর্গমূল ৭, শুধু ধনাত্মক মান।", "7² = 49 এবং (-7)² = 49, তাই x = ±7।", "একটাই মূল, ৭।"],
      banglish: ["49 er root 7, ektai uttor.", "7² = 49 ar (-7)² = 49, tai x = ±7.", "ekta answer, 7."],
    },
  }),

  // Trigonometry
  written({
    id: "trig_1",
    misconception: trig_ratio_swap,
    examSourceBadge: `${BOARD} · Trigonometric Ratios`,
    promptEn: "What is the exact value of sin(30°)? (write as fraction, e.g. 1/2)",
    promptBn: "sin(30°)-এর সঠিক মান কত? (ভগ্নাংশে লেখো, যেমন 1/2)",
    canonicalAnswer: "1/2",
    acceptedAnswers: ["0.5"],
    commonTrapAnswers: ["√3/2", "sqrt(3)/2", "root3/2"],
    hintEn: "sin(30°) = 1/2 while cos(30°) = √3/2.",
    hintBn: "sin(30°) = 1/2 আর cos(30°) = √3/2।",
    reasoningChips: {
      en: ["Thought sin 30 is root 3 by 2.", "sin rises from 0 to 1, so sin 30° = 1/2.", "I mixed up sin and cos."],
      bn: ["ভেবেছিলাম sin 30 = √3/2।", "sin 0 থেকে 1 পর্যন্ত বাড়ে, তাই sin 30° = 1/2।", "sin আর cos গুলিয়ে ফেলেছি।"],
      banglish: ["bhebechilam sin 30 = root 3 by 2.", "sin 0 theke 1 e bare, tai sin 30° = 1/2.", "sin cos guliye felechi."],
    },
  }),
  written({
    id: "trig_2",
    misconception: trig_ratio_swap,
    examSourceBadge: `${BOARD} · Trigonometric Ratios`,
    promptEn: "What is the exact value of 2 × sin(30°) + cos(60°)? (write fraction or decimal)",
    promptBn: "মান বের করো: 2 × sin(30°) + cos(60°) (ভগ্নাংশ বা দশমিকে লেখো)",
    canonicalAnswer: "3/2",
    acceptedAnswers: ["1.5"],
    commonTrapAnswers: ["√3", "sqrt(3)", "√3+1/2"],
    hintEn: "Both sin(30°) and cos(60°) equal 1/2.",
    hintBn: "sin(30°) এবং cos(60°) উভয়েরই মান 1/2।",
    reasoningChips: {
      en: ["Swapped sin and cos: used √3/2 for sin 30.", "sin 30° = 1/2 and cos 60° = 1/2, so 1 + 1/2 = 3/2.", "Thought cos 60 is root 3 by 2."],
      bn: ["sin আর cos এর মান উল্টে ফেলেছি।", "sin 30° = 1/2 এবং cos 60° = 1/2, তাই 3/2।", "ভেবেছিলাম cos 60 = √3/2।"],
      banglish: ["sin cos ulte felechi.", "sin 30° = 1/2 ar cos 60° = 1/2, tai 3/2.", "bhebechilam cos 60 = root 3 by 2."],
    },
  }),
  written({
    id: "trig_3",
    misconception: trig_ratio_swap,
    examSourceBadge: `${BOARD} · Trigonometric Ratios`,
    promptEn: "What is the exact value of sin(60°)? (e.g. √3/2 or 1/2)",
    promptBn: "sin(60°)-এর সঠিক মান কত? (যেমন √3/2 বা 1/2)",
    canonicalAnswer: "√3/2",
    acceptedAnswers: ["sqrt(3)/2", "root3/2"],
    commonTrapAnswers: ["1/2", "0.5"],
    hintEn: "sin(60°) = cos(30°) = √3/2; sin(30°) = cos(60°) = 1/2.",
    hintBn: "sin(60°) = cos(30°) = √3/2; আর sin(30°) = cos(60°) = 1/2।",
    reasoningChips: {
      en: ["I thought sin 60 is 1/2.", "sin 60° = cos 30° = √3/2.", "Mixed up sin and cos for 60°."],
      bn: ["ভেবেছিলাম sin 60 = 1/2, sin আর cos গুলিয়ে ফেলেছি।", "sin 60° = cos 30° = √3/2।", "লম্ব আর ভূমি উল্টে ফেলেছি।"],
      banglish: ["sin 60 = 1/2 bhebechilam, guliye felechi.", "sin 60° = cos 30° = root 3 by 2.", "lombo ar bhumi ulte felechi."],
    },
  }),

  // Algebraic identities: (a ± b)²
  written({
    id: "iden_1",
    misconception: bracket_expansion_power,
    examSourceBadge: `${BOARD} · Quadratic Surd`,
    promptEn: "Expand: (a - b)²",
    promptBn: "বিস্তার করো: (a - b)²",
    canonicalAnswer: "a² - 2ab + b²",
    acceptedAnswers: ["a²-2ab+b²"],
    commonTrapAnswers: ["a²-b²", "a²+b²"],
    hintEn: "(a - b)² = (a - b)(a - b). Multiply all four pairs.",
    hintBn: "(a - b)² = (a - b)(a - b)। চারটি জোড়াই গুণ করো।",
    reasoningChips: {
      en: ["I squared each term: a² and b², so a² - b².", "(a - b)(a - b) = a² - ab - ab + b² = a² - 2ab + b².", "There is no middle term."],
      bn: ["প্রতিটি পদের বর্গ করেছি, তাই a² - b²।", "(a - b)(a - b) = a² - 2ab + b²।", "মাঝের পদ লাগে না ভেবেছি।"],
      banglish: ["duto borgo korechi, tai a² - b².", "(a - b)(a - b) = a² - 2ab + b².", "2ab bhule gechi."],
    },
  }),
  written({
    id: "iden_2",
    misconception: bracket_expansion_power,
    examSourceBadge: `${BOARD} · Quadratic Surd`,
    promptEn: "Expand: (x + 3)²",
    promptBn: "বিস্তার করো: (x + 3)²",
    canonicalAnswer: "x² + 6x + 9",
    acceptedAnswers: ["x²+6x+9"],
    commonTrapAnswers: ["x²+9", "x²+3²"],
    hintEn: "Middle term is 2 × x × 3 = 6x.",
    hintBn: "মাঝের পদ = 2 × x × 3 = 6x।",
    reasoningChips: {
      en: ["Square of x is x² and square of 3 is 9, so x² + 9.", "(x + 3)² = x² + 2·x·3 + 9 = x² + 6x + 9.", "Forgot the 2ab term."],
      bn: ["x এর বর্গ x² আর ৩ এর বর্গ ৯, তাই x² + 9।", "(x + 3)² = x² + 6x + 9, মাঝের পদ 2·x·3।", "2ab বাদ দিয়েছি।"],
      banglish: ["x er borgo x² ar 3 er borgo 9, alada alada borgo.", "(x + 3)² = x² + 6x + 9, majher pod 2·x·3.", "2ab baad diyechi."],
    },
  }),
  written({
    id: "iden_3",
    misconception: bracket_expansion_power,
    examSourceBadge: `${BOARD} · Quadratic Surd`,
    promptEn: "Expand: (2y - 5)²",
    promptBn: "বিস্তার করো: (2y - 5)²",
    canonicalAnswer: "4y² - 20y + 25",
    acceptedAnswers: ["4y²-20y+25"],
    commonTrapAnswers: ["4y²-25", "4y²+25", "2y²-25"],
    hintEn: "Use a² - 2ab + b² with a = 2y, b = 5: middle term 2 × 2y × 5 = 20y.",
    hintBn: "a = 2y, b = 5 নিয়ে a² - 2ab + b²: মাঝের পদ 2 × 2y × 5 = 20y।",
    reasoningChips: {
      en: ["Squared both terms: 4y² - 25.", "a = 2y, b = 5: 4y² - 20y + 25.", "No middle term needed for a square."],
      bn: ["দুটো পদের আলাদা বর্গ করেছি: 4y² - 25।", "a = 2y, b = 5: 4y² - 20y + 25।", "মাঝের পদ বাদ দিয়েছি।"],
      banglish: ["prottek tar borgo: 4y² - 25.", "a = 2y, b = 5: 4y² - 20y + 25.", "majher term lage na bhebechi."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Physical Science — Behaviour of Gases (Madhyamik 2019 Q3.2, Q3.2 OR, Q5.4)
// ---------------------------------------------------------------------------

const gas_celsius_kelvin = misconception({
  id: "gas_celsius_kelvin",
  examId: "madhyamik",
  subjectId: "physical_science",
  chapterId: "ps_gas",
  topic: "Gas Laws",
  topicBn: "গ্যাসের আচরণ (Gas Laws)",
  titleEn: "Using °C instead of kelvin in gas-law calculations",
  titleBn: "গ্যাসের সূত্রে কেলভিনের বদলে °C ব্যবহার করা",
  explanationEn:
    "Puts the Celsius reading straight into PV = nRT or V₁/T₁ = V₂/T₂ (e.g. T = 7 instead of 280 K), or drops the temperature factor when 0 °C appears.",
  explanationBn:
    "PV = nRT বা V₁/T₁ = V₂/T₂ সূত্রে সেলসিয়াস মান সরাসরি বসানো (যেমন 280 K-এর বদলে T = 7), অথবা 0 °C এলে উষ্ণতার পদটাই বাদ দেওয়া।",
  remedyEn: "Gas laws work only on the absolute scale: always convert T(K) = t(°C) + 273 before substituting.",
  remedyBn: "গ্যাসের সূত্র শুধু পরম স্কেলে খাটে: বসানোর আগে সবসময় T(K) = t(°C) + 273 করে নাও।",
  reasoningKeywords: {
    en: ["used 7 degrees", "used celsius", "in celsius", "did not add 273", "didn't add 273", "forgot 273", "without converting to kelvin", "temperature stays the same", "ignored temperature", "273 c is 273 k", "is the same as 273 k", "put t = 7 straight"],
    bn: ["২৭৩ যোগ করিনি", "273 যোগ করিনি", "কেলভিনে বদলাইনি", "সেলসিয়াসেই বসিয়েছি", "উষ্ণতা বাদ দিয়েছি", "উষ্ণতা একই ধরেছি", "273 k একই"],
    banglish: ["273 jog kori ni", "273 add kori ni", "kelvin e change kori ni", "celsius e boshiyechi", "temperature bad diyechi", "temperature same dhorechi", "273 k ek bhebechi"],
  },
  topicKeywords: ["kelvin", "celsius", "charles", "boyle", "gas law", "pv=nrt", "কেলভিন", "সেলসিয়াস", "চার্লস", "বয়েল", "গ্যাসের সূত্র"],
});

const PS_QUESTIONS: QuestionItem[] = [
  written({
    id: "gas_1",
    misconception: gas_celsius_kelvin,
    examSourceBadge: `${MP} · Physical Science Q3.2`,
    promptEn: "1 g of a gas occupies 410 mL at 7 °C and 2 atm pressure. Find the molar mass of the gas (R = 0.082 L atm mol⁻¹ K⁻¹). Give the answer in g/mol.",
    promptBn: "কোনো গ্যাসের 1 গ্রাম 7 °C উষ্ণতায় ও 2 atm চাপে 410 mL আয়তন অধিকার করে। গ্যাসটির মোলার ভর নির্ণয় করো (R = 0.082 লিটার অ্যাটমস্ফিয়ার মোল⁻¹ K⁻¹)। উত্তর g/mol এককে দাও।",
    canonicalAnswer: "28",
    acceptedAnswers: ["28 g/mol", "28g/mol", "28.0"],
    commonTrapAnswers: ["0.7", "0.028"],
    hintEn: "n = PV/RT with V = 0.410 L and T = 7 + 273 = 280 K; then M = mass ÷ n.",
    hintBn: "n = PV/RT, যেখানে V = 0.410 L এবং T = 7 + 273 = 280 K; তারপর M = ভর ÷ n।",
    reasoningChips: {
      en: ["I put T = 7 straight into PV = nRT, so M came out 0.7.", "T = 280 K, n = (2 × 0.41)/(0.082 × 280) = 1/28 mol, so M = 28 g/mol.", "I used celsius and also kept V in mL."],
      bn: ["PV = nRT-তে সরাসরি T = 7 বসিয়েছি, তাই 0.7 পেয়েছি — 273 যোগ করিনি।", "T = 280 K, n = (2 × 0.41)/(0.082 × 280) = 1/28, তাই M = 28 g/mol।", "সেলসিয়াসেই বসিয়েছি, আয়তনও mL-এ রেখেছি।"],
      banglish: ["PV = nRT te T = 7 boshiyechi, 273 jog kori ni.", "T = 280 K, n = 1/28 mol, tai M = 28 g/mol.", "celsius e boshiyechi, volume o mL e rekhechi."],
    },
  }),
  written({
    id: "gas_2",
    misconception: gas_celsius_kelvin,
    examSourceBadge: `${MP} · Physical Science Q3.2 (OR)`,
    promptEn: "At STP a fixed mass of gas occupies 273 cm³. At what pressure (in cmHg) will it occupy 300 cm³ at 27 °C?",
    promptBn: "STP-তে নির্দিষ্ট ভরের একটি গ্যাস 273 cm³ আয়তন অধিকার করে। কত চাপে (cmHg এককে) 27 °C উষ্ণতায় ওই গ্যাসটি 300 cm³ আয়তন অধিকার করবে?",
    canonicalAnswer: "76",
    acceptedAnswers: ["76 cmHg", "76cmhg", "76 cm"],
    commonTrapAnswers: ["69.16", "69.2", "69"],
    hintEn: "P₂ = P₁V₁T₂/(T₁V₂) with T₁ = 273 K (0 °C) and T₂ = 300 K (27 °C).",
    hintBn: "P₂ = P₁V₁T₂/(T₁V₂), যেখানে T₁ = 273 K (0 °C) এবং T₂ = 300 K (27 °C)।",
    reasoningChips: {
      en: ["0 °C can't go in the formula, so I ignored temperature and used Boyle's law: 69.16 cmHg.", "P₂ = 76 × 273 × 300 / (273 × 300) = 76 cmHg.", "I used 27 and 0 as the temperatures."],
      bn: ["0 °C সূত্রে বসানো যায় না, তাই উষ্ণতা বাদ দিয়েছি: 69.16 cmHg।", "P₂ = 76 × 273 × 300 / (273 × 300) = 76 cmHg।", "উষ্ণতা হিসেবে 27 আর 0 বসিয়েছি — কেলভিনে বদলাইনি।"],
      banglish: ["0 °C formula te bosano jay na, tai temperature bad diyechi: 69.16.", "P₂ = 76 × 273 × 300 / (273 × 300) = 76 cmHg.", "27 ar 0 boshiyechi, kelvin e change kori ni."],
    },
  }),
  written({
    id: "gas_3",
    misconception: gas_celsius_kelvin,
    examSourceBadge: `${MP} · Physical Science Q5.4`,
    promptEn: "At STP an ideal gas occupies 273 cm³. What volume (in cm³) will it occupy at 76 cmHg pressure and 273 °C?",
    promptBn: "STP-তে কোনো আদর্শ গ্যাস 273 cm³ আয়তন অধিকার করে। 76 cmHg চাপে ও 273 °C উষ্ণতায় ওই গ্যাস কত আয়তন (cm³) অধিকার করবে?",
    canonicalAnswer: "546",
    acceptedAnswers: ["546 cm³", "546cm3", "546 cm3"],
    commonTrapAnswers: ["273"],
    hintEn: "Pressure is unchanged, so V₂ = V₁ × T₂/T₁ with T₁ = 273 K and T₂ = 273 + 273 = 546 K.",
    hintBn: "চাপ অপরিবর্তিত, তাই V₂ = V₁ × T₂/T₁, যেখানে T₁ = 273 K এবং T₂ = 273 + 273 = 546 K।",
    reasoningChips: {
      en: ["273 °C is the same as 273 K, so the volume stays 273 cm³.", "T₂ = 546 K, so V₂ = 273 × 546/273 = 546 cm³.", "Temperature stays the same, so the volume doesn't change."],
      bn: ["273 °C আর 273 K একই ভেবেছি, তাই আয়তন 273 cm³।", "T₂ = 546 K, তাই V₂ = 273 × 546/273 = 546 cm³।", "উষ্ণতা একই ধরেছি, তাই আয়তন বদলায়নি।"],
      banglish: ["273 °C ar 273 K ek bhebechi, tai 273 cm³.", "T₂ = 546 K, tai V₂ = 546 cm³.", "temperature same dhorechi, volume change hoy ni."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Life Science — Heredity (Madhyamik 2019 Q1.8, Q2.23, Q4.3)
// ---------------------------------------------------------------------------

const mendel_ratio_confusion = misconception({
  id: "mendel_ratio_confusion",
  examId: "madhyamik",
  subjectId: "life_science",
  chapterId: "ls_heredity",
  topic: "Mendelian Ratios",
  topicBn: "মেন্ডেলের অনুপাত (Heredity)",
  titleEn: "Mixing up genotypic ratio, phenotypic ratio and gamete count",
  titleBn: "জিনোটাইপিক অনুপাত, ফেনোটাইপিক অনুপাত ও গ্যামেটের সংখ্যা গুলিয়ে ফেলা",
  explanationEn:
    "Gives 3 : 1 where the genotypic ratio 1 : 2 : 1 is asked, or counts gametes as if every gene were heterozygous (4 gametes from RRYY).",
  explanationBn:
    "জিনোটাইপিক অনুপাত 1 : 2 : 1 জানতে চাইলেও 3 : 1 লেখা, বা প্রতিটি জিন হেটেরোজাইগাস ধরে গ্যামেট গোনা (RRYY থেকে 4 রকম গ্যামেট)।",
  remedyEn:
    "Phenotype = what shows (3 : 1, 9 : 3 : 3 : 1); genotype = allele combinations (1 : 2 : 1). Gamete types = 2ⁿ where n counts only the heterozygous pairs.",
  remedyBn:
    "ফেনোটাইপ = যা দেখা যায় (3 : 1, 9 : 3 : 3 : 1); জিনোটাইপ = অ্যালিলের সমন্বয় (1 : 2 : 1)। গ্যামেটের প্রকার = 2ⁿ, যেখানে n শুধু হেটেরোজাইগাস জোড়ার সংখ্যা।",
  reasoningKeywords: {
    en: ["phenotypic ratio is 3:1", "used 3:1", "same as phenotype", "2 to the power 2", "two genes so 4", "every pea gives 4 gametes", "genotype and phenotype are the same", "2² = 4 types", "so the ratio is 3:1"],
    bn: ["3:1 লিখেছি", "ফেনোটাইপ আর জিনোটাইপ এক", "দুটো জিন তাই 4", "চার রকম গ্যামেট", "৩:১ ধরেছি"],
    banglish: ["3:1 likhechi", "phenotype ar genotype ek", "duto gene tai 4", "char rokom gamete", "3 is to 1 dhorechi"],
  },
  topicKeywords: ["mendel", "genotype", "phenotype", "gamete", "monohybrid", "dihybrid", "মেন্ডেল", "জিনোটাইপ", "ফেনোটাইপ", "গ্যামেট", "সংকর"],
});

const LS_QUESTIONS: QuestionItem[] = [
  written({
    id: "mendel_1",
    misconception: mendel_ratio_confusion,
    examSourceBadge: `${MP} · Life Science Q1.8`,
    promptEn: "How many types of gametes are produced by a pea plant of genotype RRYY?",
    promptBn: "RRYY জিনোটাইপযুক্ত মটরগাছ থেকে কত ধরনের গ্যামেট উৎপন্ন হয়?",
    canonicalAnswer: "1",
    acceptedAnswers: ["one", "1 type", "ry", "এক"],
    commonTrapAnswers: ["4", "2", "16"],
    hintEn: "A homozygous pair (RR, YY) can only pass on one allele, so every gamete is RY.",
    hintBn: "হোমোজাইগাস জোড়া (RR, YY) একটিই অ্যালিল দিতে পারে, তাই সব গ্যামেট RY।",
    reasoningChips: {
      en: ["Two genes, so 2² = 4 types of gametes.", "Both pairs are homozygous, so every gamete is RY: 1 type.", "Every pea gives 4 gametes like RrYy."],
      bn: ["দুটো জিন তাই 4 রকম গ্যামেট।", "দুটি জোড়াই হোমোজাইগাস, তাই সব গ্যামেট RY — 1 ধরনের।", "RrYy-এর মতো চার রকম গ্যামেট ধরেছি।"],
      banglish: ["duto gene tai 4 rokom gamete.", "duto jora-i homozygous, tai sob gamete RY: 1 rokom.", "RrYy er moto char rokom gamete dhorechi."],
    },
  }),
  written({
    id: "mendel_2",
    misconception: mendel_ratio_confusion,
    examSourceBadge: `${MP} · Life Science Q2.23`,
    promptEn: "What is the genotypic ratio of the F₂ generation in Mendel's monohybrid cross?",
    promptBn: "মেন্ডেলের একসংকর জননের পরীক্ষায় প্রাপ্ত দ্বিতীয় অপত্য জনুর (F₂) জিনোটাইপিক অনুপাত কত?",
    canonicalAnswer: "1:2:1",
    acceptedAnswers: ["1 : 2 : 1"],
    commonTrapAnswers: ["3:1", "3 : 1", "9:3:3:1"],
    hintEn: "Tt × Tt gives TT : Tt : tt = 1 : 2 : 1; the 3 : 1 is the phenotypic (tall : dwarf) ratio.",
    hintBn: "Tt × Tt থেকে TT : Tt : tt = 1 : 2 : 1; 3 : 1 হল ফেনোটাইপিক (লম্বা : বেঁটে) অনুপাত।",
    reasoningChips: {
      en: ["The F₂ ratio is 3:1, so I used 3:1.", "Tt × Tt → TT : Tt : tt = 1 : 2 : 1.", "Genotype and phenotype are the same ratio."],
      bn: ["F₂-এর অনুপাত 3:1 লিখেছি।", "Tt × Tt → TT : Tt : tt = 1 : 2 : 1।", "ফেনোটাইপ আর জিনোটাইপ এক অনুপাত ভেবেছি।"],
      banglish: ["F2 te 3:1 likhechi.", "Tt × Tt → TT : Tt : tt = 1 : 2 : 1.", "phenotype ar genotype ek ratio bhebechi."],
    },
  }),
  written({
    id: "mendel_3",
    misconception: mendel_ratio_confusion,
    examSourceBadge: `${MP} · Life Science Q4.3`,
    promptEn:
      "A pure black, rough-coated guinea pig (BBRR) is crossed with a pure white, smooth-coated one (bbrr). What is the phenotypic ratio of the F₂ generation?",
    promptBn: "একটি বিশুদ্ধ কালো ও অমসৃণ লোমযুক্ত (BBRR) গিনিপিগের সঙ্গে একটি বিশুদ্ধ সাদা ও মসৃণ লোমযুক্ত (bbrr) গিনিপিগের সংকরায়ণ করা হল। F₂ জনুর ফেনোটাইপিক অনুপাত কত?",
    canonicalAnswer: "9:3:3:1",
    acceptedAnswers: ["9 : 3 : 3 : 1"],
    commonTrapAnswers: ["3:1", "1:2:1", "1:1:1:1"],
    hintEn: "Two independent traits: (3 : 1) × (3 : 1) = 9 : 3 : 3 : 1 for black-rough : black-smooth : white-rough : white-smooth.",
    hintBn: "দুটি স্বাধীন বৈশিষ্ট্য: (3 : 1) × (3 : 1) = 9 : 3 : 3 : 1।",
    reasoningChips: {
      en: ["Black is dominant, so the ratio is 3:1.", "Two independent traits give (3:1) × (3:1) = 9:3:3:1.", "I used the genotypic 1:2:1 ratio."],
      bn: ["কালো প্রকট, তাই 3:1 লিখেছি।", "দুটি স্বাধীন বৈশিষ্ট্যে (3:1) × (3:1) = 9:3:3:1।", "জিনোটাইপের 1:2:1 অনুপাত বসিয়েছি।"],
      banglish: ["kalo dominant, tai 3:1 likhechi.", "(3:1) × (3:1) = 9:3:3:1.", "genotype er 1:2:1 boshiyechi."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Bengali — সমাস (Madhyamik 2019 Q1.12, Q1.13, Q2.4.4)
// ---------------------------------------------------------------------------

const samas_identification = misconception({
  id: "samas_identification",
  examId: "madhyamik",
  subjectId: "bengali",
  chapterId: "bn_samas",
  topic: "Samas",
  topicBn: "সমাস",
  titleEn: "Confusing বহুব্রীহি, কর্মধারয় and তৎপুরুষ samas",
  titleBn: "বহুব্রীহি, কর্মধারয় ও তৎপুরুষ সমাস গুলিয়ে ফেলা",
  explanationEn:
    "Picks the samas from the surface form instead of checking whose meaning dominates: e.g. calls কৃত্তিবাস (one whose garment is a hide) কর্মধারয়, or মেঘে ঢাকা (covered by clouds) কর্মধারয়.",
  explanationBn:
    "কোন পদের অর্থ প্রধান তা না দেখে বাইরের রূপ দেখে সমাস ঠিক করা: যেমন কৃত্তিবাস (কৃত্তি বাস যার) বা মেঘে ঢাকা (মেঘ দ্বারা ঢাকা)-কে কর্মধারয় বলা।",
  remedyEn:
    "Write the ব্যাসবাক্য first. If a third person/thing is meant (… যার) it is বহুব্রীহি; if a case-ending links the words (দ্বারা, থেকে …) it is তৎপুরুষ; if both words describe the same thing (যে … সে …) it is কর্মধারয়.",
  remedyBn:
    "আগে ব্যাসবাক্য লেখো। অন্য কাউকে বোঝালে (… যার) বহুব্রীহি; বিভক্তি দিয়ে পদ জুড়লে (দ্বারা, থেকে …) তৎপুরুষ; দুটি পদ একই বস্তুকে বোঝালে (যে … সে …) কর্মধারয়।",
  reasoningKeywords: {
    en: ["looked like karmadharay", "both words are nouns so tatpurush", "did not write the bysbakya", "guessed the samas", "second word leads", "so i wrote কর্মধারয়"],
    bn: ["কর্মধারয় ভেবেছি", "ব্যাসবাক্য লিখিনি", "পরপদ প্রধান তাই তৎপুরুষ", "বিশেষণ বিশেষ্য ভেবেছি", "অনুমানে লিখেছি"],
    banglish: ["karmadharay bhebechi", "bysbakyo likhini", "porpod prodhan tai tatpurush", "anumane likhechi", "bisheshon bhebechi"],
  },
  topicKeywords: ["samas", "সমাস", "ব্যাসবাক্য", "বহুব্রীহি", "কর্মধারয়", "তৎপুরুষ", "bohubrihi", "karmadharay", "tatpurush"],
});

const BN_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "samas_1",
    misconception: samas_identification,
    examSourceBadge: `${MP} · বাংলা Q1.12`,
    promptEn: "Choose the right answer: যে সমাসে সমস্যমান পদ দুটির উভয় পদই বিশেষ্য ও পরপদের অর্থ প্রাধান্য পায়, তাকে বলে —",
    promptBn: "সঠিক উত্তরটি নির্বাচন করো: যে সমাসে সমস্যমান পদ দুটির উভয় পদই বিশেষ্য ও পরপদের অর্থ প্রাধান্য পায়, তাকে বলে —",
    options: [
      ["A", "তৎপুরুষ", "তৎপুরুষ সমাস", "তৎপুরুষ সমাস"],
      ["B", "কর্মধারয়", "কর্মধারয় সমাস", "কর্মধারয় সমাস"],
      ["C", "দ্বন্দ্ব", "দ্বন্দ্ব সমাস", "দ্বন্দ্ব সমাস"],
      ["D", "অব্যয়ীভাব", "অব্যয়ীভাব সমাস", "অব্যয়ীভাব সমাস"],
    ],
    correct: "B",
    traps: ["A"],
    alsoAccept: ["কর্মধারয় সমাস"],
    hintEn: "Both words name the same thing (e.g. রাজর্ষি = যিনি রাজা তিনিই ঋষি) and the second word's meaning leads: that is কর্মধারয়.",
    hintBn: "দুটি পদই একই বস্তুকে বোঝায় (যেমন রাজর্ষি = যিনি রাজা তিনিই ঋষি) এবং পরপদের অর্থ প্রধান: এটি কর্মধারয়।",
    reasoningChips: {
      en: ["The second word leads, so I chose তৎপুরুষ.", "Both are nouns naming the same thing, so it is কর্মধারয়.", "I guessed the samas without the ব্যাসবাক্য."],
      bn: ["পরপদ প্রধান তাই তৎপুরুষ বেছেছি।", "দুটি বিশেষ্যই একই বস্তুকে বোঝায় — যিনি রাজা তিনিই ঋষি — তাই কর্মধারয়।", "ব্যাসবাক্য লিখিনি, অনুমানে লিখেছি।"],
      banglish: ["porpod prodhan tai tatpurush bechechi.", "duto noun-i ek jinish bojhay, tai karmadharay.", "bysbakyo likhini, anumane likhechi."],
    },
  }),
  mcq({
    id: "samas_2",
    misconception: samas_identification,
    examSourceBadge: `${MP} · বাংলা Q1.13`,
    promptEn: "‘কৃত্তিবাস রামায়ণ রচনা করেন’ — the word ‘কৃত্তিবাস’ is an example of which samas?",
    promptBn: "‘কৃত্তিবাস রামায়ণ রচনা করেন’ — নিম্নরেখ পদ ‘কৃত্তিবাস’ কোন্ সমাসের উদাহরণ?",
    options: [
      ["A", "কর্মধারয়", "কর্মধারয় সমাস", "কর্মধারয় সমাস"],
      ["B", "তৎপুরুষ", "তৎপুরুষ সমাস", "তৎপুরুষ সমাস"],
      ["C", "বহুব্রীহি", "বহুব্রীহি সমাস", "বহুব্রীহি সমাস"],
      ["D", "দ্বন্দ্ব", "দ্বন্দ্ব সমাস", "দ্বন্দ্ব সমাস"],
    ],
    correct: "C",
    traps: ["A", "B"],
    alsoAccept: ["বহুব্রীহি সমাস"],
    hintEn: "ব্যাসবাক্য: কৃত্তি (চর্ম) বাস যার — it names a third person, so বহুব্রীহি.",
    hintBn: "ব্যাসবাক্য: কৃত্তি (চর্ম) বাস যার — অন্য একজনকে বোঝাচ্ছে, তাই বহুব্রীহি।",
    reasoningChips: {
      en: ["It looked like karmadharay: কৃত্তি is the বাস.", "কৃত্তি বাস যার — it means a third person, so বহুব্রীহি.", "Both words are nouns so tatpurush."],
      bn: ["কৃত্তিই বাস — কর্মধারয় ভেবেছি।", "কৃত্তি বাস যার — অন্য কাউকে বোঝায়, তাই বহুব্রীহি।", "দুটোই বিশেষ্য তাই তৎপুরুষ ভেবেছি — ব্যাসবাক্য লিখিনি।"],
      banglish: ["krittii-i bas, karmadharay bhebechi.", "kritti bas jar — onno kauke bojhay, tai bohubrihi.", "bysbakyo likhini, tatpurush bhebechi."],
    },
  }),
  written({
    id: "samas_3",
    misconception: samas_identification,
    examSourceBadge: `${MP} · বাংলা Q2.4.4`,
    promptEn: "Name the samas of ‘মেঘে ঢাকা’ (write it with the ব্যাসবাক্য in mind).",
    promptBn: "‘মেঘে ঢাকা’ শব্দটির ব্যাসবাক্যসহ সমাসের নাম উল্লেখ করো।",
    canonicalAnswer: "করণ তৎপুরুষ",
    acceptedAnswers: ["করণ তৎপুরুষ সমাস", "তৎপুরুষ", "তৎপুরুষ সমাস"],
    commonTrapAnswers: ["কর্মধারয়", "কর্মধারয় সমাস", "বহুব্রীহি"],
    hintEn: "ব্যাসবাক্য: মেঘ দ্বারা ঢাকা — the case-ending দ্বারা (করণ) links the words, so করণ তৎপুরুষ.",
    hintBn: "ব্যাসবাক্য: মেঘ দ্বারা ঢাকা — ‘দ্বারা’ (করণ) বিভক্তি পদ দুটিকে জুড়েছে, তাই করণ তৎপুরুষ।",
    reasoningChips: {
      en: ["মেঘ describes ঢাকা, so I wrote কর্মধারয়.", "মেঘ দ্বারা ঢাকা — the দ্বারা ending makes it করণ তৎপুরুষ.", "I guessed the samas without the ব্যাসবাক্য."],
      bn: ["মেঘ বিশেষণ বিশেষ্য ভেবেছি, তাই কর্মধারয়।", "মেঘ দ্বারা ঢাকা — দ্বারা বিভক্তি, তাই করণ তৎপুরুষ।", "ব্যাসবাক্য লিখিনি, অনুমানে লিখেছি।"],
      banglish: ["megh bisheshon bhebechi, tai karmadharay.", "megh dara dhaka — tai koron tatpurush.", "bysbakyo likhini, anumane likhechi."],
    },
  }),
];

// ---------------------------------------------------------------------------
// English — Tense in transformation (Madhyamik 2019 Q4, Q5B(iii), Q5B(i))
// ---------------------------------------------------------------------------

const tense_transformation = misconception({
  id: "tense_transformation",
  examId: "madhyamik",
  subjectId: "english",
  chapterId: "en_grammar",
  topic: "Tense in Voice & Narration",
  topicBn: "Voice ও Narration-এ Tense",
  titleEn: "Losing the correct tense when transforming a sentence",
  titleBn: "বাক্য রূপান্তরের সময় সঠিক Tense হারিয়ে ফেলা",
  explanationEn:
    "Keeps the reported verb in the present perfect (‘what he has written’), uses ‘have entered’ for an action before another past action, or shifts tense when only the voice should change.",
  explanationBn:
    "Indirect speech-এ present perfect রেখে দেওয়া (‘what he has written’), অতীতের আগের ঘটনায় ‘have entered’ লেখা, অথবা শুধু voice বদলানোর সময় tense-ও বদলে ফেলা।",
  remedyEn:
    "Narration with a past reporting verb: shift back (has/have → had). Earlier of two past actions: past perfect (had + V3). Voice change: keep the tense, change only the form (has worked → has been worked).",
  remedyBn:
    "Reporting verb past হলে tense এক ধাপ পিছোবে (has/have → had)। দুটি অতীত ঘটনার আগেরটি: past perfect (had + V3)। Voice বদলে tense একই থাকে (has worked → has been worked)।",
  reasoningKeywords: {
    en: ["kept has", "kept the present perfect", "no change in tense", "has written stays", "used have entered", "changed the tense to past", "used were worked", "had been because past"],
    bn: ["tense বদলাইনি", "has রেখে দিয়েছি", "tense বদলে ফেলেছি", "have entered লিখেছি"],
    banglish: ["tense bodlai ni", "has rekhe diyechi", "tense bodle felechi", "have entered likhechi"],
  },
  topicKeywords: ["narration", "indirect speech", "voice", "tense", "past perfect", "reported speech", "change the voice", "ন্যারেশন", "উক্তি"],
});

const EN_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "tense_1",
    misconception: tense_transformation,
    examSourceBadge: `${MP} · English Q4`,
    promptEn: "Choose the correct alternative: When Mrs. Gupta returned home she noticed at once that thieves ______ her house during her absence.",
    promptBn: "সঠিক বিকল্পটি বেছে নাও — When Mrs. Gupta returned home she noticed at once that thieves ______ her house during her absence.",
    options: [
      ["A", "enter", "enter", "enter"],
      ["B", "have entered", "have entered", "have entered"],
      ["C", "had entered", "had entered", "had entered"],
      ["D", "entered", "entered", "entered"],
    ],
    correct: "C",
    traps: ["B", "D"],
    hintEn: "The thieves came BEFORE she noticed (a past action): the earlier past action takes the past perfect, ‘had entered’.",
    hintBn: "চোরেরা ঢুকেছিল তিনি লক্ষ করার আগে — অতীতের আগের ঘটনায় past perfect: ‘had entered’।",
    reasoningChips: {
      en: ["The action is finished, so I used have entered.", "Entering happened before she noticed, so the past perfect ‘had entered’.", "Simple past is enough, so entered."],
      bn: ["কাজটা শেষ, তাই have entered লিখেছি।", "লক্ষ করার আগেই চোর ঢুকেছিল, তাই past perfect ‘had entered’।", "Simple past যথেষ্ট ভেবে entered লিখেছি — tense বদলাইনি।"],
      banglish: ["kaj shesh, tai have entered likhechi.", "notice korar agei chor dhukechilo, tai past perfect had entered.", "simple past entered likhechi, tense bodlai ni."],
    },
  }),
  mcq({
    id: "tense_2",
    misconception: tense_transformation,
    examSourceBadge: `${MP} · English Q5B(iii)`,
    promptEn: "Change into Indirect Speech: “What have you written, Sachin?” the teacher said.",
    promptBn: "Indirect Speech-এ পরিবর্তন করো: “What have you written, Sachin?” the teacher said.",
    options: [
      ["A", "The teacher asked Sachin what he had written.", "The teacher asked Sachin what he had written.", "The teacher asked Sachin what he had written."],
      ["B", "The teacher asked Sachin what he has written.", "The teacher asked Sachin what he has written.", "The teacher asked Sachin what he has written."],
      ["C", "The teacher asked Sachin what had he written.", "The teacher asked Sachin what had he written.", "The teacher asked Sachin what had he written."],
      ["D", "The teacher told Sachin what he wrote.", "The teacher told Sachin what he wrote.", "The teacher told Sachin what he wrote."],
    ],
    correct: "A",
    traps: ["B", "C"],
    hintEn: "Past reporting verb ‘said’ → ‘asked’; present perfect ‘have written’ shifts back to ‘had written’; a question becomes statement word order.",
    hintBn: "Reporting verb said (past) → asked; ‘have written’ পিছিয়ে ‘had written’; প্রশ্নবাক্য বিবৃতির word order পায়।",
    reasoningChips: {
      en: ["I kept has written, the present perfect stays.", "Past reporting verb, so have written → had written, in statement order.", "I kept the question order: what had he written."],
      bn: ["has রেখে দিয়েছি — present perfect একই থাকে ভেবেছি।", "Reporting verb past, তাই have written → had written, বিবৃতির ক্রমে।", "প্রশ্নের ক্রম রেখে দিয়েছি: what had he written।"],
      banglish: ["has rekhe diyechi, present perfect same.", "reporting verb past, tai have written → had written.", "question order rekhe diyechi."],
    },
  }),
  mcq({
    id: "tense_3",
    misconception: tense_transformation,
    examSourceBadge: `${MP} · English Q5B(i)`,
    promptEn: "Change the voice: He has worked out the answers carefully.",
    promptBn: "Voice পরিবর্তন করো: He has worked out the answers carefully.",
    options: [
      ["A", "The answers have been worked out carefully by him.", "The answers have been worked out carefully by him.", "The answers have been worked out carefully by him."],
      ["B", "The answers had been worked out carefully by him.", "The answers had been worked out carefully by him.", "The answers had been worked out carefully by him."],
      ["C", "The answers were worked out carefully by him.", "The answers were worked out carefully by him.", "The answers were worked out carefully by him."],
      ["D", "The answers are worked out carefully by him.", "The answers are worked out carefully by him.", "The answers are worked out carefully by him."],
    ],
    correct: "A",
    traps: ["B", "C"],
    hintEn: "Voice change keeps the tense: present perfect active (has worked) → present perfect passive (have been worked, plural subject ‘answers’).",
    hintBn: "Voice বদলালে tense একই থাকে: has worked → have been worked (subject ‘answers’ বহুবচন)।",
    reasoningChips: {
      en: ["It happened in the past, so I changed the tense to past: were worked out.", "Present perfect stays: The answers have been worked out carefully by him.", "Used had been because past."],
      bn: ["অতীতের কাজ, তাই tense বদলে ফেলেছি: were worked out।", "Present perfect একই থাকে: The answers have been worked out carefully by him।", "অতীত ভেবে had been লিখেছি।"],
      banglish: ["otit er kaj, tai tense bodle felechi: were worked out.", "present perfect same thake: have been worked out.", "had been likhechi otit bhebe."],
    },
  }),
];

// ---------------------------------------------------------------------------
// History — anchor-year chronology (Madhyamik 2019 Q1.1, Q1.4, Q1.12)
// ---------------------------------------------------------------------------

const anchor_year_chronology = misconception({
  id: "anchor_year_chronology",
  examId: "madhyamik",
  subjectId: "history",
  chapterId: "h_alt_ideas",
  topic: "Chronology",
  topicBn: "সময়ক্রম (ইতিহাস)",
  titleEn: "Pulling a famous anchor year (1857, 1905) onto a nearby event",
  titleBn: "বিখ্যাত সাল (১৮৫৭, ১৯০৫) পাশের ঘটনায় বসিয়ে দেওয়া",
  explanationEn:
    "Remembers the big landmark year and attaches it to a related event one year off: Calcutta University's founding (1857) for its first BA exam (1858), Bengal partition (1905) for the Technical Institute (1906) or Mohun Bagan's IFA Shield (1911).",
  explanationBn:
    "বড় ঘটনার সাল মনে রেখে পাশের ঘটনায় বসিয়ে দেওয়া: কলকাতা বিশ্ববিদ্যালয় প্রতিষ্ঠা (১৮৫৭) আর প্রথম বি.এ. পরীক্ষা (১৮৫৮), বঙ্গভঙ্গ (১৯০৫) আর বেঙ্গল টেকনিক্যাল ইন্সটিটিউট (১৯০৬) বা মোহনবাগানের আই.এফ.এ. শিল্ড (১৯১১)।",
  remedyEn: "Build a mini timeline: anchor year → what followed it. 1857 founding → 1858 first BA; 1905 partition → 1906 national education (Technical Institute) → 1911 IFA Shield & partition annulled.",
  remedyBn: "ছোট সময়রেখা বানাও: মূল সাল → তার পরের ঘটনা। ১৮৫৭ প্রতিষ্ঠা → ১৮৫৮ প্রথম বি.এ.; ১৯০৫ বঙ্গভঙ্গ → ১৯০৬ জাতীয় শিক্ষা (টেকনিক্যাল ইন্সটিটিউট) → ১৯১১ শিল্ড জয় ও বঙ্গভঙ্গ রদ।",
  reasoningKeywords: {
    en: ["same year as the university", "same year as partition", "1857 is the famous year", "swadeshi year 1905", "picked the famous year"],
    bn: ["বঙ্গভঙ্গের বছরেই", "বিশ্ববিদ্যালয়ের বছরেই", "বিখ্যাত সাল বেছেছি", "স্বদেশির বছর", "১৯০৫ ভেবেছি", "১৮৫৭ ভেবেছি"],
    banglish: ["bongobhongo r bochore", "university r bochore", "famous sal bechechi", "1905 bhebechi", "1857 bhebechi"],
  },
  topicKeywords: ["history", "year", "1857", "1905", "1911", "ইতিহাস", "সাল", "itihas", "shield", "mohun bagan", "বঙ্গভঙ্গ"],
});

const HIST_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "hist_1",
    misconception: anchor_year_chronology,
    chapterId: "h_ideas",
    examSourceBadge: `${MP} · ইতিহাস Q1.1`,
    promptEn: "Mohun Bagan Club won the IFA Shield in —",
    promptBn: "মোহনবাগান ক্লাব আই.এফ.এ. শিল্ড জয় করেছিল —",
    options: [
      ["A", "1890", "1890", "১৮৯০ খ্রিঃ"],
      ["B", "1905", "1905", "১৯০৫ খ্রিঃ"],
      ["C", "1911", "1911", "১৯১১ খ্রিঃ"],
      ["D", "1917", "1917", "১৯১৭ খ্রিঃ"],
    ],
    correct: "C",
    traps: ["B"],
    hintEn: "The barefoot win over the East Yorkshire Regiment came in 1911, six years after the partition.",
    hintBn: "খালি পায়ে ইস্ট ইয়র্কশায়ার রেজিমেন্টকে হারানোর জয় ১৯১১ সালে, বঙ্গভঙ্গের ছয় বছর পর।",
    reasoningChips: {
      en: ["It was a nationalist moment, so the swadeshi year 1905.", "The famous barefoot win was in 1911.", "I picked the famous year of the partition."],
      bn: ["জাতীয়তাবাদী ঘটনা, তাই স্বদেশির বছর ১৯০৫ ভেবেছি।", "খালি পায়ে বিখ্যাত জয় ১৯১১ সালে।", "বঙ্গভঙ্গের বছরেই ধরেছি।"],
      banglish: ["swadeshi r bochor, tai 1905 bhebechi.", "khali paye famous joy 1911 e.", "bongobhongo r bochore dhorechi."],
    },
  }),
  mcq({
    id: "hist_2",
    misconception: anchor_year_chronology,
    chapterId: "h_reform",
    examSourceBadge: `${MP} · ইতিহাস Q1.4`,
    promptEn: "The first B.A. examination of the University of Calcutta was held in —",
    promptBn: "কলকাতা বিশ্ববিদ্যালয়ের প্রথম বি. এ. পরীক্ষা অনুষ্ঠিত হয় —",
    options: [
      ["A", "1857", "1857", "১৮৫৭ খ্রিঃ"],
      ["B", "1858", "1858", "১৮৫৮ খ্রিঃ"],
      ["C", "1859", "1859", "১৮৫৯ খ্রিঃ"],
      ["D", "1860", "1860", "১৮৬০ খ্রিঃ"],
    ],
    correct: "B",
    traps: ["A"],
    hintEn: "The university was founded in 1857; its first B.A. examination followed in 1858.",
    hintBn: "বিশ্ববিদ্যালয় প্রতিষ্ঠা ১৮৫৭ সালে; প্রথম বি.এ. পরীক্ষা তার পরের বছর, ১৮৫৮ সালে।",
    reasoningChips: {
      en: ["Same year as the university was founded, 1857.", "Founded in 1857, first B.A. exam in 1858.", "1857 is the famous year, so I picked it."],
      bn: ["বিশ্ববিদ্যালয়ের বছরেই, ১৮৫৭।", "প্রতিষ্ঠা ১৮৫৭, প্রথম বি.এ. ১৮৫৮।", "১৮৫৭ ভেবেছি — বিখ্যাত সাল বেছেছি।"],
      banglish: ["university r bochore, 1857.", "protishtha 1857, prothom BA 1858.", "1857 bhebechi, famous sal bechechi."],
    },
  }),
  mcq({
    id: "hist_3",
    misconception: anchor_year_chronology,
    chapterId: "h_alt_ideas",
    examSourceBadge: `${MP} · ইতিহাস Q1.12`,
    promptEn: "The Bengal Technical Institute was founded in —",
    promptBn: "বেঙ্গল টেকনিক্যাল ইন্সটিটিউট প্রতিষ্ঠিত হয় —",
    options: [
      ["A", "1905", "1905", "১৯০৫ খ্রিঃ"],
      ["B", "1906", "1906", "১৯০৬ খ্রিঃ"],
      ["C", "1911", "1911", "১৯১১ খ্রিঃ"],
      ["D", "1912", "1912", "১৯১২ খ্রিঃ"],
    ],
    correct: "B",
    traps: ["A"],
    hintEn: "It grew out of the national-education response to the 1905 partition and opened in 1906.",
    hintBn: "১৯০৫-এর বঙ্গভঙ্গের প্রতিক্রিয়ায় জাতীয় শিক্ষা আন্দোলন থেকে এটি ১৯০৬ সালে প্রতিষ্ঠিত হয়।",
    reasoningChips: {
      en: ["Same year as partition, 1905.", "National education followed the partition: founded in 1906.", "Swadeshi year 1905, so I picked it."],
      bn: ["বঙ্গভঙ্গের বছরেই, ১৯০৫।", "বঙ্গভঙ্গের পর জাতীয় শিক্ষা আন্দোলন: প্রতিষ্ঠা ১৯০৬।", "স্বদেশির বছর ১৯০৫ ভেবেছি।"],
      banglish: ["bongobhongo r bochore, 1905.", "bongobhonger pore jatiyo shiksha: 1906.", "1905 bhebechi, swadeshi r bochor."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Geography — look-alike terms (Madhyamik 2019 Q1.1, Q1.5, Q1.6)
// ---------------------------------------------------------------------------

const geo_lookalike_terms = misconception({
  id: "geo_lookalike_terms",
  examId: "madhyamik",
  subjectId: "geography",
  chapterId: "g_hydrosphere",
  topic: "Look-alike Terms",
  topicBn: "কাছাকাছি পরিভাষা (ভূগোল)",
  titleEn: "Swapping paired geography terms (আরোহণ/অবরোহণ, অ্যাপোজি/পেরিজি, হিমপ্রাচীর/হিমশৈল)",
  titleBn: "জোড়া পরিভাষা গুলিয়ে ফেলা (আরোহণ/অবরোহণ, অ্যাপোজি/পেরিজি, হিমপ্রাচীর/হিমশৈল)",
  explanationEn:
    "Picks the partner term: degradation for raising the land, perigee for the farthest Moon, iceberg for the warm–cold current boundary.",
  explanationBn:
    "জোড়ার অন্য শব্দটি বেছে নেওয়া: ভূমি উঁচু হওয়াকে অবরোহণ, চাঁদের সবচেয়ে দূরের অবস্থানকে পেরিজি, উষ্ণ–শীতল স্রোতের মিলনস্থলকে হিমশৈল বলা।",
  remedyEn:
    "Use word roots: আরোহণ = going up (aggradation), অবরোহণ = going down; apo- = away (apogee, farthest), peri- = near; হিমপ্রাচীর = a ‘cold wall’ where currents meet, হিমশৈল = a floating ice mountain.",
  remedyBn:
    "শব্দমূল ধরো: আরোহণ = ওঠা, অবরোহণ = নামা; অ্যাপো = দূরে (অ্যাপোজি, সবচেয়ে দূর), পেরি = কাছে; হিমপ্রাচীর = স্রোত মেলার ‘শীতল প্রাচীর’, হিমশৈল = ভাসমান বরফের পাহাড়।",
  reasoningKeywords: {
    en: ["mixed up apogee and perigee", "perigee means far", "degradation raises", "iceberg forms where currents meet", "swapped the terms"],
    bn: ["অ্যাপোজি পেরিজি গুলিয়ে", "পেরিজি মানে দূরে", "অবরোহণে উঁচু হয়", "হিমশৈল ভেবেছি", "জোড়া শব্দ গুলিয়ে"],
    banglish: ["apogee perigee guliye", "perigee mane dure", "aborohon e uchu hoy", "himshoil bhebechi", "jora shobdo guliye"],
  },
  topicKeywords: ["apogee", "perigee", "aggradation", "degradation", "ocean current", "অ্যাপোজি", "পেরিজি", "আরোহণ", "অবরোহণ", "হিমপ্রাচীর", "সমুদ্রস্রোত", "bhugol", "ভূগোল"],
});

const GEO_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "geo_1",
    misconception: geo_lookalike_terms,
    chapterId: "g_exogenetic",
    examSourceBadge: `${MP} · ভূগোল Q1.1`,
    promptEn: "The process by which the height of the Earth's surface increases is called —",
    promptBn: "যে প্রক্রিয়ায় ভূপৃষ্ঠের উচ্চতা বৃদ্ধি পায়, তাকে বলে —",
    options: [
      ["A", "aggradation", "Aggradation", "আরোহণ প্রক্রিয়া"],
      ["B", "degradation", "Degradation", "অবরোহণ প্রক্রিয়া"],
      ["C", "weathering", "Weathering", "আবহবিকার প্রক্রিয়া"],
      ["D", "denudation", "Denudation", "নগ্নীভবন প্রক্রিয়া"],
    ],
    correct: "A",
    traps: ["B"],
    alsoAccept: ["আরোহণ", "আরোহণ প্রক্রিয়া"],
    hintEn: "Deposition builds the land up: that is aggradation (আরোহণ). Degradation (অবরোহণ) lowers it.",
    hintBn: "সঞ্চয়ের ফলে ভূমি উঁচু হয়: এটি আরোহণ। অবরোহণে ভূমি নিচু হয়।",
    reasoningChips: {
      en: ["Degradation raises the land, so B.", "Deposition builds the land up: aggradation (আরোহণ).", "I swapped the terms: both sound alike."],
      bn: ["অবরোহণে উঁচু হয় ভেবেছি।", "সঞ্চয়ে ভূমি উঁচু হয়: আরোহণ।", "জোড়া শব্দ গুলিয়ে ফেলেছি।"],
      banglish: ["aborohon e uchu hoy bhebechi.", "sonchoy e bhumi uchu hoy: arohon.", "jora shobdo guliye felechi."],
    },
  }),
  mcq({
    id: "geo_2",
    misconception: geo_lookalike_terms,
    chapterId: "g_hydrosphere",
    examSourceBadge: `${MP} · ভূগোল Q1.5`,
    promptEn: "The place where a warm ocean current and a cold ocean current meet is called —",
    promptBn: "উষ্ণ সমুদ্রস্রোত এবং শীতল সমুদ্রস্রোত যে স্থানে মিলিত হয় তাকে বলে —",
    options: [
      ["A", "cold wall", "Cold wall (হিমপ্রাচীর)", "হিমপ্রাচীর"],
      ["B", "iceberg", "Iceberg (হিমশৈল)", "হিমশৈল"],
      ["C", "ice avalanche", "Ice avalanche", "হিমানী সম্প্রপাত"],
      ["D", "ice shrub", "Ice shrub", "হিমগুল্ম"],
    ],
    correct: "A",
    traps: ["B"],
    alsoAccept: ["হিমপ্রাচীর"],
    hintEn: "The sharp temperature boundary looks like a wall of cold water: হিমপ্রাচীর (cold wall). An iceberg is floating ice.",
    hintBn: "তাপমাত্রার তীক্ষ্ণ সীমানা শীতল জলের দেয়ালের মতো: হিমপ্রাচীর। হিমশৈল হল ভাসমান বরফ।",
    reasoningChips: {
      en: ["An iceberg forms where currents meet, so B.", "The cold-water boundary is the cold wall (হিমপ্রাচীর).", "Both start with হিম, so I swapped the terms."],
      bn: ["স্রোত মেলার জায়গায় হিমশৈল ভেবেছি।", "শীতল জলের সীমানা হল হিমপ্রাচীর।", "দুটোই ‘হিম’ দিয়ে শুরু — জোড়া শব্দ গুলিয়ে ফেলেছি।"],
      banglish: ["himshoil bhebechi.", "shitol joler shimana holo himprachir.", "duto-i him diye shuru, jora shobdo guliye felechi."],
    },
  }),
  mcq({
    id: "geo_3",
    misconception: geo_lookalike_terms,
    chapterId: "g_hydrosphere",
    examSourceBadge: `${MP} · ভূগোল Q1.6`,
    promptEn: "When the distance between the Earth and the Moon is the greatest, it is called —",
    promptBn: "পৃথিবী ও চাঁদের মধ্যে দূরত্ব সর্বাধিক হলে তাকে বলে —",
    options: [
      ["A", "syzygy", "Syzygy", "সিজিগি"],
      ["B", "perigee", "Perigee", "পেরিজি"],
      ["C", "apogee", "Apogee", "অ্যাপোজি"],
      ["D", "aphelion", "Aphelion", "অপসূর"],
    ],
    correct: "C",
    traps: ["B", "D"],
    alsoAccept: ["অ্যাপোজি"],
    hintEn: "apo- = away: apogee is the Moon's farthest point; perigee is nearest. Aphelion is about the Sun, not the Moon.",
    hintBn: "অ্যাপো = দূরে: অ্যাপোজি চাঁদের সবচেয়ে দূরের অবস্থান; পেরিজি সবচেয়ে কাছের। অপসূর সূর্যের ক্ষেত্রে।",
    reasoningChips: {
      en: ["Perigee means far, so B.", "apo- means away: farthest Moon is apogee.", "I mixed up apogee and perigee with aphelion."],
      bn: ["পেরিজি মানে দূরে ভেবেছি।", "অ্যাপো মানে দূরে: চাঁদ সবচেয়ে দূরে থাকলে অ্যাপোজি।", "অ্যাপোজি পেরিজি গুলিয়ে অপসূর লিখেছি।"],
      banglish: ["perigee mane dure bhebechi.", "apo mane dure: apogee.", "apogee perigee guliye aphelion likhechi."],
    },
  }),
];

export const MADHYAMIK_MISCONCEPTIONS: MisconceptionDef[] = [
  adding_denominators,
  sign_distribution,
  quadratic_missing_root,
  trig_ratio_swap,
  bracket_expansion_power,
  gas_celsius_kelvin,
  mendel_ratio_confusion,
  samas_identification,
  tense_transformation,
  anchor_year_chronology,
  geo_lookalike_terms,
];

export const MADHYAMIK_QUESTIONS: QuestionItem[] = [
  ...MATH_QUESTIONS,
  ...PS_QUESTIONS,
  ...LS_QUESTIONS,
  ...BN_QUESTIONS,
  ...EN_QUESTIONS,
  ...HIST_QUESTIONS,
  ...GEO_QUESTIONS,
];
