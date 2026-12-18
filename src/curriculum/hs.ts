/**
 * Higher Secondary (WBCHSE, Class XII only) traps and questions.
 * Anchor items come from the WBCHSE HS 2024 papers in `Questions & Syllabus/HS(WBCHSE) Questions/`;
 * the other variants are board-style items on the same Class XII chapter.
 */
import { mcq, misconception, written } from "./builders.js";
import type { MisconceptionDef, QuestionItem } from "./types.js";

const HS = "WBCHSE HS 2024";
const BOARD = "WBCHSE HS · Board-style";

// ---------------------------------------------------------------------------
// Mathematics — Inverse trigonometric functions (HS 2024 Maths Q1(ii))
// ---------------------------------------------------------------------------

const principal_value_range = misconception({
  id: "principal_value_range",
  examId: "hs",
  subjectId: "mathematics",
  chapterId: "hm_inverse_trig",
  topic: "Inverse Trigonometric Functions",
  topicBn: "বিপরীত ত্রিকোণমিতিক অপেক্ষক",
  titleEn: "Cancelling sin⁻¹(sin x) to x outside the principal-value range",
  titleBn: "মুখ্য মানের সীমার বাইরে sin⁻¹(sin x) = x ধরে নেওয়া",
  explanationEn:
    "Writes sin⁻¹(sin 5π/6) = 5π/6 although sin⁻¹ only returns values in [-π/2, π/2] (cos⁻¹ in [0, π], tan⁻¹ in (-π/2, π/2)).",
  explanationBn:
    "sin⁻¹-এর মান শুধু [-π/2, π/2]-এর মধ্যে (cos⁻¹-এর [0, π], tan⁻¹-এর (-π/2, π/2)) — তবুও sin⁻¹(sin 5π/6) = 5π/6 লিখে ফেলা।",
  remedyEn: "First check the principal range. If x is outside it, find the angle inside the range with the same sine/cosine/tangent (e.g. sin 5π/6 = sin π/6).",
  remedyBn: "আগে মুখ্য মানের সীমা দেখো। x তার বাইরে হলে সীমার ভিতরে একই sin/cos/tan-এর মানের কোণ খোঁজো (যেমন sin 5π/6 = sin π/6)।",
  reasoningKeywords: {
    en: ["inverse cancels", "they cancel", "sin inverse of sin is the angle", "cancelled sin and sin inverse", "same angle back"],
    bn: ["কেটে যায়", "একে অপরকে কাটে", "একই কোণ ফেরত", "সীমা দেখিনি"],
    banglish: ["kete jay", "ekoi kon ferot", "range dekhini", "cancel kore diyechi"],
  },
  topicKeywords: ["principal value", "inverse trigonometric", "sin inverse", "cos inverse", "tan inverse", "মুখ্য মান", "বিপরীত ত্রিকোণমিতিক", "mukhyo man"],
});

const det_scalar_power = misconception({
  id: "det_scalar_power",
  examId: "hs",
  subjectId: "mathematics",
  chapterId: "hm_determinants",
  topic: "Determinants",
  topicBn: "নির্ণায়ক",
  titleEn: "Taking |kA| = k|A| instead of kⁿ|A|",
  titleBn: "|kA| = kⁿ|A|-এর বদলে k|A| লেখা",
  explanationEn: "Multiplies the determinant by k once, forgetting that k multiplies every one of the n rows of an n × n matrix.",
  explanationBn: "n × n ম্যাট্রিক্সের প্রতিটি সারি k দিয়ে গুণ হয় — এটা ভুলে নির্ণায়ককে একবার k দিয়ে গুণ করা।",
  remedyEn: "Each row contributes one factor k, so for an n × n matrix |kA| = kⁿ|A| (3 × 3 → k³|A|, and |−A| = −|A| for odd n).",
  remedyBn: "প্রতিটি সারি একটি করে k দেয়, তাই n × n ম্যাট্রিক্সে |kA| = kⁿ|A| (3 × 3 → k³|A|; বিজোড় n-এ |−A| = −|A|)।",
  reasoningKeywords: {
    en: ["k comes out once", "take k out once", "multiplied the determinant by k", "k times the determinant", "just multiply by 3", "multiplied the determinant by 3"],
    bn: ["k একবার বেরোয়", "একবার k দিয়ে গুণ", "নির্ণায়ককে k দিয়ে গুণ"],
    banglish: ["k ekbar beroy", "ekbar k diye gun", "determinant ke k diye gun"],
  },
  topicKeywords: ["determinant", "matrix", "|ka|", "নির্ণায়ক", "ম্যাট্রিক্স", "nirnayok", "matrix order"],
});

const MATH_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "pv_1",
    misconception: principal_value_range,
    examSourceBadge: `${HS} · Mathematics Q1(ii)`,
    promptEn: "The principal value of sin⁻¹(sin(5π/6)) is",
    promptBn: "sin⁻¹(sin(5π/6))-এর মুখ্য মান হবে",
    options: [
      ["A", "π/6", "π/6", "π/6"],
      ["B", "5π/6", "5π/6", "5π/6"],
      ["C", "π/2", "π/2", "π/2"],
      ["D", "π/3", "π/3", "π/3"],
    ],
    correct: "A",
    traps: ["B"],
    alsoAccept: ["pi/6"],
    hintEn: "5π/6 is outside [-π/2, π/2]. sin(5π/6) = sin(π − π/6) = sin(π/6), and π/6 is inside the range.",
    hintBn: "5π/6 সীমা [-π/2, π/2]-এর বাইরে। sin(5π/6) = sin(π − π/6) = sin(π/6), আর π/6 সীমার ভিতরে।",
    reasoningChips: {
      en: ["sin inverse of sin is the angle, so 5π/6.", "5π/6 is outside [-π/2, π/2]; sin 5π/6 = sin π/6, so π/6.", "They cancel, so the same angle back."],
      bn: ["sin⁻¹ আর sin একে অপরকে কাটে, তাই 5π/6।", "5π/6 সীমার বাইরে; sin 5π/6 = sin π/6, তাই π/6।", "একই কোণ ফেরত আসে ভেবেছি — সীমা দেখিনি।"],
      banglish: ["sin inverse ar sin kete jay, tai 5π/6.", "5π/6 range er baire; sin 5π/6 = sin π/6, tai π/6.", "range dekhini, cancel kore diyechi."],
    },
  }),
  mcq({
    id: "pv_2",
    misconception: principal_value_range,
    examSourceBadge: `${BOARD} · Inverse Trigonometric Functions`,
    promptEn: "The principal value of cos⁻¹(cos(7π/6)) is",
    promptBn: "cos⁻¹(cos(7π/6))-এর মুখ্য মান হবে",
    options: [
      ["A", "7π/6", "7π/6", "7π/6"],
      ["B", "5π/6", "5π/6", "5π/6"],
      ["C", "π/6", "π/6", "π/6"],
      ["D", "-π/6", "−π/6", "−π/6"],
    ],
    correct: "B",
    traps: ["A"],
    alsoAccept: ["5pi/6"],
    hintEn: "cos⁻¹ returns values in [0, π]. cos(7π/6) = cos(2π − 7π/6) = cos(5π/6), and 5π/6 is in [0, π].",
    hintBn: "cos⁻¹-এর মান [0, π]-এর মধ্যে। cos(7π/6) = cos(2π − 7π/6) = cos(5π/6), আর 5π/6 সীমার ভিতরে।",
    reasoningChips: {
      en: ["They cancel, so 7π/6.", "7π/6 is outside [0, π]; cos 7π/6 = cos 5π/6, so 5π/6.", "Same angle back, so 7π/6."],
      bn: ["কেটে যায়, তাই 7π/6।", "7π/6 সীমা [0, π]-এর বাইরে; cos 7π/6 = cos 5π/6, তাই 5π/6।", "একই কোণ ফেরত ভেবেছি।"],
      banglish: ["kete jay, tai 7π/6.", "7π/6 range er baire; cos 7π/6 = cos 5π/6, tai 5π/6.", "cancel kore diyechi."],
    },
  }),
  mcq({
    id: "pv_3",
    misconception: principal_value_range,
    examSourceBadge: `${BOARD} · Inverse Trigonometric Functions`,
    promptEn: "The principal value of tan⁻¹(tan(3π/4)) is",
    promptBn: "tan⁻¹(tan(3π/4))-এর মুখ্য মান হবে",
    options: [
      ["A", "3π/4", "3π/4", "3π/4"],
      ["B", "π/4", "π/4", "π/4"],
      ["C", "-π/4", "−π/4", "−π/4"],
      ["D", "-3π/4", "−3π/4", "−3π/4"],
    ],
    correct: "C",
    traps: ["A", "B"],
    alsoAccept: ["-pi/4"],
    hintEn: "tan⁻¹ returns values in (−π/2, π/2). tan(3π/4) = tan(3π/4 − π) = tan(−π/4).",
    hintBn: "tan⁻¹-এর মান (−π/2, π/2)-এর মধ্যে। tan(3π/4) = tan(3π/4 − π) = tan(−π/4)।",
    reasoningChips: {
      en: ["They cancel, so 3π/4.", "3π/4 is outside (−π/2, π/2); tan 3π/4 = tan(−π/4), so −π/4.", "Same angle back but positive, π/4."],
      bn: ["কেটে যায়, তাই 3π/4।", "3π/4 সীমার বাইরে; tan 3π/4 = tan(−π/4), তাই −π/4।", "একই কোণ ফেরত ধরেছি, π/4।"],
      banglish: ["kete jay, tai 3π/4.", "3π/4 range er baire; tan 3π/4 = tan(−π/4), tai −π/4.", "cancel kore π/4 dhorechi."],
    },
  }),
  mcq({
    id: "det_1",
    misconception: det_scalar_power,
    examSourceBadge: `${HS} · Mathematics Q1(iii)`,
    promptEn: "If A is a square matrix of order 3, then |kA| is (k is a constant)",
    promptBn: "A একটি তৃতীয় ক্রমের বর্গ ম্যাট্রিক্স হলে |kA|-এর মান হবে (k একটি ধ্রুবক)",
    options: [
      ["A", "k|A|", "k|A|", "k|A|"],
      ["B", "k^2|A|", "k²|A|", "k²|A|"],
      ["C", "k^3|A|", "k³|A|", "k³|A|"],
      ["D", "3k|A|", "3k|A|", "3k|A|"],
    ],
    correct: "C",
    traps: ["A", "D"],
    alsoAccept: ["k³|A|"],
    hintEn: "kA multiplies all 3 rows by k, and each row gives one factor k: |kA| = k³|A|.",
    hintBn: "kA-তে তিনটি সারিই k দিয়ে গুণ হয়, প্রতিটি সারি একটি করে k দেয়: |kA| = k³|A|।",
    reasoningChips: {
      en: ["k comes out once, so k|A|.", "Each of the 3 rows gives a factor k, so k³|A|.", "Order 3, so 3k|A|."],
      bn: ["k একবার বেরোয়, তাই k|A|।", "তিনটি সারির প্রতিটি থেকে একটি k, তাই k³|A|।", "ক্রম ৩ তাই 3k|A| — একবার k দিয়ে গুণ করেছি।"],
      banglish: ["k ekbar beroy, tai k|A|.", "3 ta row theke 3 ta k, tai k³|A|.", "order 3 tai 3k|A|, ekbar k diye gun."],
    },
  }),
  written({
    id: "det_2",
    misconception: det_scalar_power,
    examSourceBadge: `${BOARD} · Determinants`,
    promptEn: "A is a 2 × 2 matrix with |A| = 5. Find |3A|.",
    promptBn: "A একটি 2 × 2 ম্যাট্রিক্স এবং |A| = 5। |3A| নির্ণয় করো।",
    canonicalAnswer: "45",
    commonTrapAnswers: ["15", "30"],
    hintEn: "For order 2, |3A| = 3²|A| = 9 × 5.",
    hintBn: "দ্বিতীয় ক্রমে |3A| = 3²|A| = 9 × 5।",
    reasoningChips: {
      en: ["Multiplied the determinant by 3: 15.", "Order 2 gives 3² = 9, so |3A| = 9 × 5 = 45.", "Just multiply by 3 for each entry pair: 30."],
      bn: ["নির্ণায়ককে k দিয়ে গুণ করেছি: 15।", "ক্রম ২, তাই 3² = 9; |3A| = 45।", "একবার k দিয়ে গুণ করে 30 পেয়েছি।"],
      banglish: ["determinant ke k diye gun korechi: 15.", "order 2, tai 3² = 9; |3A| = 45.", "ekbar k diye gun kore 30."],
    },
  }),
  written({
    id: "det_3",
    misconception: det_scalar_power,
    examSourceBadge: `${BOARD} · Determinants`,
    promptEn: "A is a 3 × 3 matrix with |A| = 4. Find |−2A|.",
    promptBn: "A একটি 3 × 3 ম্যাট্রিক্স এবং |A| = 4। |−2A| নির্ণয় করো।",
    canonicalAnswer: "-32",
    commonTrapAnswers: ["-8", "32", "8"],
    hintEn: "|−2A| = (−2)³|A| = −8 × 4.",
    hintBn: "|−2A| = (−2)³|A| = −8 × 4।",
    reasoningChips: {
      en: ["k comes out once: −2 × 4 = −8.", "(−2)³ = −8 for a 3 × 3 matrix, so |−2A| = −32.", "Took 2³ but dropped the minus: 32."],
      bn: ["k একবার বেরোয়: −2 × 4 = −8।", "3 × 3-এ (−2)³ = −8, তাই |−2A| = −32।", "2³ নিয়েছি কিন্তু মাইনাস বাদ দিয়েছি: 32।"],
      banglish: ["k ekbar beroy: −8.", "3 × 3 e (−2)³ = −8, tai −32.", "2³ niyechi, minus bad: 32."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Physics — Magnetic force F = BIl sin θ (HS 2024 Physics Q1(iv))
// ---------------------------------------------------------------------------

const magnetic_force_angle = misconception({
  id: "magnetic_force_angle",
  examId: "hs",
  subjectId: "physics",
  chapterId: "hp_magnetic",
  topic: "Magnetic Force",
  topicBn: "চৌম্বক বল",
  titleEn: "Thinking the magnetic force is largest when current or velocity is along the field",
  titleBn: "প্রবাহ বা বেগ ক্ষেত্রের দিকে থাকলে চৌম্বক বল সর্বাধিক ভাবা",
  explanationEn: "Forgets the sin θ in F = BIl sin θ (or qvB sin θ): along the field (θ = 0°) the force is zero, and it is largest at θ = 90°.",
  explanationBn: "F = BIl sin θ (বা qvB sin θ)-এর sin θ ভুলে যাওয়া: ক্ষেত্র বরাবর (θ = 0°) বল শূন্য, θ = 90°-তে সর্বাধিক।",
  remedyEn: "Always keep sin θ: F = BIl sin θ. θ = 0° → F = 0; θ = 90° → F = BIl (maximum).",
  remedyBn: "সবসময় sin θ রাখো: F = BIl sin θ। θ = 0° → F = 0; θ = 90° → F = BIl (সর্বাধিক)।",
  reasoningKeywords: {
    en: ["along the field gives maximum", "parallel gives maximum", "forgot sin theta", "no sin", "used cos", "so the force is qvb", "so the force is bil", "force is just bil", "force is just qvb"],
    bn: ["ক্ষেত্রের সমান্তরালে সর্বাধিক", "sin θ ভুলে", "cos নিয়েছি", "sin বাদ দিয়েছি"],
    banglish: ["field er parallel e maximum", "sin theta bhule", "cos niyechi", "sin bad diyechi"],
  },
  topicKeywords: ["magnetic force", "lorentz", "bil", "qvb", "magnetic field", "চৌম্বক বল", "চৌম্বকক্ষেত্র", "choumbok"],
});

const PHYSICS_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "mf_1",
    misconception: magnetic_force_angle,
    examSourceBadge: `${HS} · Physics Q1(iv)`,
    promptEn: "A long straight current-carrying wire is kept at an angle θ with an external uniform magnetic field. The wire will experience the maximum force if",
    promptBn: "একটি তড়িৎবাহী দীর্ঘ ঋজু তার বহিঃস্থ সুষম চৌম্বকক্ষেত্রের সঙ্গে θ কোণ করে রাখা আছে। তারটি সর্বোচ্চ বল অনুভব করবে যদি",
    options: [
      ["A", "0°", "θ = 0°", "θ = 0°"],
      ["B", "30°", "θ = 30°", "θ = 30°"],
      ["C", "60°", "θ = 60°", "θ = 60°"],
      ["D", "90°", "θ = 90°", "θ = 90°"],
    ],
    correct: "D",
    traps: ["A"],
    alsoAccept: ["90", "θ = 90°", "theta = 90"],
    hintEn: "F = BIl sin θ, and sin θ is largest (= 1) at θ = 90°.",
    hintBn: "F = BIl sin θ, আর sin θ সর্বাধিক (= 1) হয় θ = 90°-তে।",
    reasoningChips: {
      en: ["Along the field gives maximum force, so θ = 0°.", "F = BIl sin θ is maximum when sin θ = 1, i.e. θ = 90°.", "Forgot sin theta, any angle gives the same force."],
      bn: ["ক্ষেত্রের সমান্তরালে সর্বাধিক বল, তাই θ = 0°।", "F = BIl sin θ, sin θ = 1 হলে সর্বাধিক — θ = 90°।", "sin θ ভুলে গেছি, তাই যেকোনো কোণে একই বল ভেবেছি।"],
      banglish: ["field er parallel e maximum, tai θ = 0°.", "F = BIl sin θ, sin θ = 1 hole maximum: θ = 90°.", "sin theta bhule gechi."],
    },
  }),
  mcq({
    id: "mf_2",
    misconception: magnetic_force_angle,
    examSourceBadge: `${BOARD} · Moving Charges and Magnetism`,
    promptEn: "A proton moves with speed v exactly parallel to a uniform magnetic field B. The magnitude of the magnetic force on it is",
    promptBn: "একটি প্রোটন v দ্রুতিতে সুষম চৌম্বকক্ষেত্র B-এর ঠিক সমান্তরালে চলছে। এর উপর চৌম্বক বলের মান হবে",
    options: [
      ["A", "qvB", "qvB", "qvB"],
      ["B", "0", "Zero", "শূন্য"],
      ["C", "qvB/2", "qvB/2", "qvB/2"],
      ["D", "2qvB", "2qvB", "2qvB"],
    ],
    correct: "B",
    traps: ["A"],
    alsoAccept: ["zero", "শূন্য"],
    hintEn: "F = qvB sin θ with θ = 0°, so F = 0.",
    hintBn: "F = qvB sin θ, θ = 0° হলে F = 0।",
    reasoningChips: {
      en: ["F = qvB, so the force is qvB.", "θ = 0°, sin 0° = 0, so F = 0.", "Parallel gives maximum force."],
      bn: ["F = qvB, তাই বল qvB — sin বাদ দিয়েছি।", "θ = 0°, sin 0° = 0, তাই F = 0।", "ক্ষেত্রের সমান্তরালে সর্বাধিক ভেবেছি।"],
      banglish: ["F = qvB, sin bad diyechi.", "θ = 0°, sin 0° = 0, tai F = 0.", "field er parallel e maximum bhebechi."],
    },
  }),
  written({
    id: "mf_3",
    misconception: magnetic_force_angle,
    examSourceBadge: `${BOARD} · Moving Charges and Magnetism`,
    promptEn: "A 0.5 m long wire carrying 2 A lies at 30° to a uniform 0.4 T magnetic field. Find the force on it (in N).",
    promptBn: "2 A তড়িৎবাহী 0.5 m লম্বা একটি তার 0.4 T সুষম চৌম্বকক্ষেত্রের সঙ্গে 30° কোণে আছে। তারের উপর বল কত (N এককে)?",
    canonicalAnswer: "0.2",
    acceptedAnswers: ["0.2 N", "0.20"],
    commonTrapAnswers: ["0.4", "0.35", "0.346"],
    hintEn: "F = BIl sin 30° = 0.4 × 2 × 0.5 × 1/2.",
    hintBn: "F = BIl sin 30° = 0.4 × 2 × 0.5 × 1/2।",
    reasoningChips: {
      en: ["F = BIl = 0.4 × 2 × 0.5 = 0.4 N (forgot sin theta).", "F = BIl sin 30° = 0.4 × 2 × 0.5 × 0.5 = 0.2 N.", "Used cos 30°, so 0.35 N."],
      bn: ["F = BIl = 0.4 N — sin θ ভুলে গেছি।", "F = BIl sin 30° = 0.2 N।", "cos নিয়েছি, তাই 0.35 N।"],
      banglish: ["F = BIl = 0.4 N, sin theta bhule.", "F = BIl sin 30° = 0.2 N.", "cos niyechi, tai 0.35 N."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Chemistry — SN1 vs SN2 reactivity (HS 2024 Chemistry Q1(vii))
// ---------------------------------------------------------------------------

const sn1_sn2_order = misconception({
  id: "sn1_sn2_order",
  examId: "hs",
  subjectId: "chemistry",
  chapterId: "hc_haloalkanes",
  topic: "SN1 / SN2 Reactivity",
  topicBn: "SN1 / SN2 সক্রিয়তা",
  titleEn: "Mixing up SN1 and SN2 reactivity orders of alkyl halides",
  titleBn: "অ্যালকাইল হ্যালাইডের SN1 ও SN2 সক্রিয়তার ক্রম গুলিয়ে ফেলা",
  explanationEn:
    "Uses the SN2 order (1° > 2° > 3°, least crowded fastest) for SN1, or the reverse. SN1 goes through a carbocation, so the most stable (3°) carbocation reacts fastest.",
  explanationBn:
    "SN1-এর জন্য SN2-এর ক্রম (1° > 2° > 3°) বা তার উল্টোটা ব্যবহার করা। SN1 কার্বোক্যাটায়নের মধ্য দিয়ে যায়, তাই সবচেয়ে স্থায়ী (3°) কার্বোক্যাটায়ন দ্রুততম।",
  remedyEn: "SN1: carbocation stability decides → 3° > 2° > 1° > CH₃X. SN2: backside attack, crowding decides → CH₃X > 1° > 2° > 3°.",
  remedyBn: "SN1: কার্বোক্যাটায়নের স্থায়িত্ব → 3° > 2° > 1° > CH₃X। SN2: পিছন থেকে আক্রমণ, ভিড় কম যত → CH₃X > 1° > 2° > 3°।",
  reasoningKeywords: {
    en: ["primary is fastest", "least crowded is fastest for sn1", "used the sn2 order", "used the sn1 order", "tertiary is too crowded", "less hindrance so faster", "most stable carbocation, so it is fastest", "least crowded is fastest, so the primary"],
    bn: ["প্রাইমারি দ্রুততম", "SN2-এর ক্রম নিয়েছি", "SN1-এর ক্রম SN2-তে", "টার্শিয়ারি বেশি ভিড়", "কার্বোক্যাটায়ন দেয়, তাই দ্রুততম", "কম বাধা তাই দ্রুত: 1°"],
    banglish: ["primary fastest", "sn2 er order niyechi", "sn1 er order sn2 te", "tertiary te beshi bhir", "carbocation, tai fastest", "kom badha tai druto: 1°"],
  },
  topicKeywords: ["sn1", "sn2", "haloalkane", "alkyl halide", "carbocation", "nucleophilic substitution", "হ্যালোঅ্যালকেন", "কার্বোক্যাটায়ন"],
});

const CHEM_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "sn_1",
    misconception: sn1_sn2_order,
    examSourceBadge: `${HS} · Chemistry Q1(vii)`,
    promptEn: "Which of the following halogen compounds will take part in the SN1 reaction fastest?",
    promptBn: "নীচের হ্যালোজেন যৌগগুলির মধ্যে কোনটি দ্রুত SN1 বিক্রিয়ায় অংশগ্রহণ করে?",
    options: [
      ["A", "2-chloro-2-methylpropane", "(CH₃)₃C–Cl, 2-chloro-2-methylpropane (3°)", "(CH₃)₃C–Cl, 2-ক্লোরো-2-মিথাইলপ্রোপেন (3°)"],
      ["B", "3-chloropentane", "3-chloropentane (2°)", "3-ক্লোরোপেন্টেন (2°)"],
      ["C", "2-chloroheptane", "2-chloroheptane (2°)", "2-ক্লোরোহেপ্টেন (2°)"],
      ["D", "1-chloroheptane", "1-chloroheptane (1°)", "1-ক্লোরোহেপ্টেন (1°)"],
    ],
    correct: "A",
    traps: ["D"],
    alsoAccept: ["(CH3)3CCl", "tertiary"],
    hintEn: "SN1 is fastest for the most stable carbocation: the tertiary (CH₃)₃C⁺.",
    hintBn: "SN1 দ্রুততম যেখানে কার্বোক্যাটায়ন সবচেয়ে স্থায়ী: টার্শিয়ারি (CH₃)₃C⁺।",
    reasoningChips: {
      en: ["Least crowded is fastest, so the primary chloride.", "SN1 runs through a carbocation; 3° is most stable, so 2-chloro-2-methylpropane.", "Used the SN2 order: primary is fastest."],
      bn: ["সবচেয়ে কম ভিড় — প্রাইমারি দ্রুততম।", "SN1-এ কার্বোক্যাটায়ন তৈরি হয়; 3° সবচেয়ে স্থায়ী, তাই 2-ক্লোরো-2-মিথাইলপ্রোপেন।", "SN2-এর ক্রম নিয়েছি।"],
      banglish: ["kom bhir, tai primary fastest.", "SN1 e carbocation; 3° sobcheye stable, tai tertiary.", "sn2 er order niyechi."],
    },
  }),
  mcq({
    id: "sn_2",
    misconception: sn1_sn2_order,
    examSourceBadge: `${BOARD} · Haloalkanes and Haloarenes`,
    promptEn: "Which alkyl chloride reacts fastest by the SN2 mechanism?",
    promptBn: "কোন অ্যালকাইল ক্লোরাইড SN2 পদ্ধতিতে দ্রুততম বিক্রিয়া করে?",
    options: [
      ["A", "CH3Cl", "CH₃Cl", "CH₃Cl"],
      ["B", "CH3CH2Cl", "CH₃CH₂Cl", "CH₃CH₂Cl"],
      ["C", "(CH3)2CHCl", "(CH₃)₂CHCl", "(CH₃)₂CHCl"],
      ["D", "(CH3)3CCl", "(CH₃)₃CCl", "(CH₃)₃CCl"],
    ],
    correct: "A",
    traps: ["D"],
    hintEn: "SN2 needs back-side attack; the least hindered carbon (CH₃Cl) reacts fastest.",
    hintBn: "SN2-এ পিছন থেকে আক্রমণ লাগে; সবচেয়ে কম বাধাযুক্ত CH₃Cl দ্রুততম।",
    reasoningChips: {
      en: ["Tertiary forms the most stable carbocation, so it is fastest.", "SN2 is a back-side attack; least hindered CH₃Cl is fastest.", "Used the SN1 order for SN2."],
      bn: ["টার্শিয়ারি সবচেয়ে স্থায়ী কার্বোক্যাটায়ন দেয়, তাই দ্রুততম ভেবেছি।", "SN2-এ পিছন থেকে আক্রমণ; সবচেয়ে কম বাধা CH₃Cl।", "SN1-এর ক্রম SN2-তে বসিয়েছি।"],
      banglish: ["tertiary te stable carbocation, tai fastest bhebechi.", "SN2 te pechon theke attack; CH₃Cl fastest.", "SN1 er order SN2 te boshiyechi."],
    },
  }),
  mcq({
    id: "sn_3",
    misconception: sn1_sn2_order,
    examSourceBadge: `${BOARD} · Haloalkanes and Haloarenes`,
    promptEn: "The correct order of SN1 reactivity of alkyl halides is",
    promptBn: "অ্যালকাইল হ্যালাইডের SN1 সক্রিয়তার সঠিক ক্রম হল",
    options: [
      ["A", "3°>2°>1°", "3° > 2° > 1°", "3° > 2° > 1°"],
      ["B", "1°>2°>3°", "1° > 2° > 3°", "1° > 2° > 3°"],
      ["C", "2°>3°>1°", "2° > 3° > 1°", "2° > 3° > 1°"],
      ["D", "1°>3°>2°", "1° > 3° > 2°", "1° > 3° > 2°"],
    ],
    correct: "A",
    traps: ["B"],
    hintEn: "Carbocation stability: 3° > 2° > 1° (more alkyl groups push electrons in).",
    hintBn: "কার্বোক্যাটায়নের স্থায়িত্ব: 3° > 2° > 1° (বেশি অ্যালকাইল গ্রুপ ইলেকট্রন ঠেলে দেয়)।",
    reasoningChips: {
      en: ["Less hindrance so faster: 1° > 2° > 3°.", "SN1 follows carbocation stability: 3° > 2° > 1°.", "Tertiary is too crowded to react quickly."],
      bn: ["কম বাধা তাই দ্রুত: 1° > 2° > 3°।", "SN1 কার্বোক্যাটায়নের স্থায়িত্ব মানে: 3° > 2° > 1°।", "টার্শিয়ারি বেশি ভিড়, তাই ধীর ভেবেছি।"],
      banglish: ["kom badha tai druto: 1° > 2° > 3°.", "SN1 carbocation stability mane: 3° > 2° > 1°.", "tertiary te beshi bhir bhebechi."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Biology — sex-chromosome syndromes (HS 2024 Biology Q1(iv))
// ---------------------------------------------------------------------------

const sex_chromosome_syndromes = misconception({
  id: "sex_chromosome_syndromes",
  examId: "hs",
  subjectId: "biology",
  chapterId: "hb_inheritance",
  topic: "Chromosomal Disorders",
  topicBn: "ক্রোমোজোমঘটিত রোগ",
  titleEn: "Swapping Turner (XO) and Klinefelter (XXY) karyotypes",
  titleBn: "টার্নার (XO) ও ক্লাইনফেল্টার (XXY) সিনড্রোমের ক্যারিওটাইপ উল্টে ফেলা",
  explanationEn: "Gives XXY (47) for Turner syndrome or XO (45) for Klinefelter syndrome, mixing the missing-X and extra-X conditions.",
  explanationBn: "টার্নারে XXY (47) বা ক্লাইনফেল্টারে XO (45) লেখা — X কম আর X বেশি অবস্থা গুলিয়ে ফেলা।",
  remedyEn: "Turner = one X missing: 44 + XO = 45, a sterile female. Klinefelter = one extra X: 44 + XXY = 47, a sterile male.",
  remedyBn: "টার্নার = একটি X কম: 44 + XO = 45, বন্ধ্যা নারী। ক্লাইনফেল্টার = একটি X বেশি: 44 + XXY = 47, বন্ধ্যা পুরুষ।",
  reasoningKeywords: {
    en: ["turner has an extra x", "klinefelter is xo", "mixed up turner and klinefelter", "turner is xxy", "extra chromosome in turner"],
    bn: ["টার্নারে X বেশি", "টার্নার আর ক্লাইনফেল্টার গুলিয়ে", "ক্লাইনফেল্টার XO"],
    banglish: ["turner e x beshi", "turner ar klinefelter guliye", "klinefelter xo"],
  },
  topicKeywords: ["turner", "klinefelter", "karyotype", "aneuploidy", "টার্নার", "ক্লাইনফেল্টার", "ক্যারিওটাইপ"],
});

const BIO_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "sx_1",
    misconception: sex_chromosome_syndromes,
    examSourceBadge: `${HS} · Biology Q1(iv)`,
    promptEn: "Which sex-chromosome condition is found in Turner's syndrome?",
    promptBn: "টার্নার সিনড্রোমে কোন্ ধরনের যৌন ক্রোমোজোম দেখা যায়?",
    options: [
      ["A", "XYY", "XYY", "XYY"],
      ["B", "XXX", "XXX", "XXX"],
      ["C", "XY", "XY", "XY"],
      ["D", "XO", "XO", "XO"],
    ],
    correct: "D",
    traps: ["A", "B"],
    alsoAccept: ["X0", "44+XO"],
    hintEn: "In Turner syndrome one X is missing: 44 + XO.",
    hintBn: "টার্নার সিনড্রোমে একটি X অনুপস্থিত: 44 + XO।",
    reasoningChips: {
      en: ["Turner has an extra X, so XXX.", "One X is missing in Turner: 44 + XO.", "Mixed up Turner and Klinefelter, an extra chromosome in Turner."],
      bn: ["টার্নারে X বেশি, তাই XXX।", "টার্নারে একটি X কম: 44 + XO।", "টার্নার আর ক্লাইনফেল্টার গুলিয়ে ফেলেছি।"],
      banglish: ["turner e x beshi, tai XXX.", "turner e ekta X kom: 44 + XO.", "turner ar klinefelter guliye felechi."],
    },
  }),
  mcq({
    id: "sx_2",
    misconception: sex_chromosome_syndromes,
    examSourceBadge: `${BOARD} · Principles of Inheritance and Variation`,
    promptEn: "The karyotype of a person with Klinefelter's syndrome is",
    promptBn: "ক্লাইনফেল্টার সিনড্রোমযুক্ত ব্যক্তির ক্যারিওটাইপ হল",
    options: [
      ["A", "44+XO", "44 + XO", "44 + XO"],
      ["B", "44+XXY", "44 + XXY", "44 + XXY"],
      ["C", "44+XX", "44 + XX", "44 + XX"],
      ["D", "45+XY", "45 + XY", "45 + XY"],
    ],
    correct: "B",
    traps: ["A"],
    alsoAccept: ["XXY"],
    hintEn: "Klinefelter = an extra X in a male: 44 + XXY (47 chromosomes).",
    hintBn: "ক্লাইনফেল্টার = পুরুষে একটি অতিরিক্ত X: 44 + XXY (47টি ক্রোমোজোম)।",
    reasoningChips: {
      en: ["Klinefelter is XO, so 44 + XO.", "Klinefelter has one extra X: 44 + XXY.", "Mixed up Turner and Klinefelter."],
      bn: ["ক্লাইনফেল্টার XO, তাই 44 + XO।", "ক্লাইনফেল্টারে একটি X বেশি: 44 + XXY।", "টার্নার আর ক্লাইনফেল্টার গুলিয়ে ফেলেছি।"],
      banglish: ["klinefelter xo, tai 44 + XO.", "klinefelter e ekta X beshi: 44 + XXY.", "turner ar klinefelter guliye felechi."],
    },
  }),
  written({
    id: "sx_3",
    misconception: sex_chromosome_syndromes,
    examSourceBadge: `${BOARD} · Principles of Inheritance and Variation`,
    promptEn: "How many chromosomes are present in the somatic cells of a person with Turner's syndrome?",
    promptBn: "টার্নার সিনড্রোমযুক্ত ব্যক্তির দেহকোশে কতগুলি ক্রোমোজোম থাকে?",
    canonicalAnswer: "45",
    acceptedAnswers: ["44+XO", "44 + XO"],
    commonTrapAnswers: ["47", "46"],
    hintEn: "44 autosomes + a single X (XO) = 45.",
    hintBn: "44টি অটোজোম + একটি X (XO) = 45।",
    reasoningChips: {
      en: ["Turner has an extra X, so 47.", "44 autosomes + XO = 45.", "Extra chromosome in Turner, so 47."],
      bn: ["টার্নারে X বেশি, তাই 47।", "44টি অটোজোম + XO = 45।", "টার্নার আর ক্লাইনফেল্টার গুলিয়ে 47 লিখেছি।"],
      banglish: ["turner e x beshi, tai 47.", "44 autosome + XO = 45.", "turner ar klinefelter guliye 47."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Computer Science — DBMS schema vs instance (HS 2024 CS Q1(xiv))
// ---------------------------------------------------------------------------

const schema_vs_instance = misconception({
  id: "schema_vs_instance",
  examId: "hs",
  subjectId: "computer_science",
  chapterId: "hcs_dbms",
  topic: "DBMS Basics",
  topicBn: "ডেটাবেসের মূল ধারণা",
  titleEn: "Confusing a database schema with a database instance",
  titleBn: "ডেটাবেসের স্কিমা ও ইনস্ট্যান্স গুলিয়ে ফেলা",
  explanationEn: "Calls the data stored at a moment the ‘schema’, or the fixed design the ‘instance’. The schema is the structure; the instance is the current contents.",
  explanationBn: "কোনো মুহূর্তে সংরক্ষিত ডেটাকে ‘স্কিমা’ বা স্থায়ী নকশাকে ‘ইনস্ট্যান্স’ বলা। স্কিমা হল গঠন; ইনস্ট্যান্স হল বর্তমান বিষয়বস্তু।",
  remedyEn: "Schema = blueprint (table names, columns, types) — rarely changes. Instance = snapshot of the rows right now — changes with every INSERT/UPDATE/DELETE.",
  remedyBn: "স্কিমা = নকশা (টেবিলের নাম, কলাম, টাইপ) — কদাচিৎ বদলায়। ইনস্ট্যান্স = এই মুহূর্তের সারিগুলির ছবি — প্রতিটি INSERT/UPDATE/DELETE-এ বদলায়।",
  reasoningKeywords: {
    en: ["schema means the data", "the data is the schema", "instance is the design", "overall data is schema", "mixed up schema and instance"],
    bn: ["স্কিমা মানে ডেটা", "ইনস্ট্যান্স মানে নকশা", "স্কিমা আর ইনস্ট্যান্স গুলিয়ে", "ডেটাই স্কিমা"],
    banglish: ["schema mane data", "instance mane design", "schema ar instance guliye", "data-i schema"],
  },
  topicKeywords: ["schema", "instance", "dbms", "database", "sql", "table", "স্কিমা", "ডেটাবেস", "ইনস্ট্যান্স"],
});

const CS_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "db_1",
    misconception: schema_vs_instance,
    examSourceBadge: `${HS} · Computer Science Q1(xiv)`,
    promptEn: "The overall data in a database at a particular moment is known as",
    promptBn: "কোনো নির্দিষ্ট মুহূর্তে ডেটাবেসে থাকা সামগ্রিক ডেটাকে বলা হয়",
    options: [
      ["A", "indexing", "Indexing", "Indexing (ইনডেক্সিং)"],
      ["B", "instance", "Instance", "Instance (ইনস্ট্যান্স)"],
      ["C", "schema", "Schema", "Schema (স্কিমা)"],
      ["D", "backup", "Backup", "Backup (ব্যাকআপ)"],
    ],
    correct: "B",
    traps: ["C"],
    hintEn: "‘At a particular moment’ = a snapshot of the stored rows: the instance.",
    hintBn: "‘নির্দিষ্ট মুহূর্তে’ = সংরক্ষিত সারিগুলির ছবি: ইনস্ট্যান্স।",
    reasoningChips: {
      en: ["Overall data is schema.", "The data at one moment is a snapshot: the instance.", "Mixed up schema and instance."],
      bn: ["স্কিমা মানে ডেটা ভেবেছি।", "এক মুহূর্তের ডেটা = ইনস্ট্যান্স।", "স্কিমা আর ইনস্ট্যান্স গুলিয়ে ফেলেছি।"],
      banglish: ["schema mane data bhebechi.", "ek muhurter data = instance.", "schema ar instance guliye felechi."],
    },
  }),
  mcq({
    id: "db_2",
    misconception: schema_vs_instance,
    examSourceBadge: `${BOARD} · Database Management System`,
    promptEn: "The overall logical design of a database, which rarely changes, is called its",
    promptBn: "ডেটাবেসের সামগ্রিক যৌক্তিক নকশা, যা কদাচিৎ বদলায়, তাকে বলে",
    options: [
      ["A", "instance", "Instance", "Instance (ইনস্ট্যান্স)"],
      ["B", "record", "Record", "Record (রেকর্ড)"],
      ["C", "schema", "Schema", "Schema (স্কিমা)"],
      ["D", "tuple", "Tuple", "Tuple (টাপল)"],
    ],
    correct: "C",
    traps: ["A"],
    hintEn: "The blueprint (tables, columns, types) is the schema.",
    hintBn: "নকশা (টেবিল, কলাম, টাইপ) হল স্কিমা।",
    reasoningChips: {
      en: ["Instance is the design.", "The fixed blueprint of tables and columns is the schema.", "Mixed up schema and instance."],
      bn: ["ইনস্ট্যান্স মানে নকশা ভেবেছি।", "টেবিল-কলামের স্থায়ী নকশা হল স্কিমা।", "স্কিমা আর ইনস্ট্যান্স গুলিয়ে ফেলেছি।"],
      banglish: ["instance mane design bhebechi.", "table-column er sthayi naksha holo schema.", "schema ar instance guliye felechi."],
    },
  }),
  mcq({
    id: "db_3",
    misconception: schema_vs_instance,
    examSourceBadge: `${BOARD} · Database Management System`,
    promptEn: "Five new rows are INSERTed into the STUDENT table. Which one has changed?",
    promptBn: "STUDENT টেবিলে পাঁচটি নতুন সারি INSERT করা হল। কোনটি বদলাল?",
    options: [
      ["A", "schema", "The schema", "স্কিমা"],
      ["B", "instance", "The instance", "ইনস্ট্যান্স"],
      ["C", "data type", "The column data types", "কলামের ডেটা টাইপ"],
      ["D", "primary key", "The primary key", "প্রাইমারি কি"],
    ],
    correct: "B",
    traps: ["A"],
    hintEn: "INSERT changes the stored rows (instance); the table structure (schema) is unchanged.",
    hintBn: "INSERT সংরক্ষিত সারি (ইনস্ট্যান্স) বদলায়; টেবিলের গঠন (স্কিমা) একই থাকে।",
    reasoningChips: {
      en: ["The data is the schema, so the schema changed.", "Only the rows changed, so the instance changed.", "Schema means the data stored now."],
      bn: ["ডেটাই স্কিমা, তাই স্কিমা বদলেছে।", "শুধু সারি বদলেছে, তাই ইনস্ট্যান্স বদলেছে।", "স্কিমা মানে ডেটা ভেবেছি।"],
      banglish: ["data-i schema, tai schema bodleche.", "shudhu row bodleche, tai instance.", "schema mane data bhebechi."],
    },
  }),
];

// ---------------------------------------------------------------------------
// Bengali — রূপতত্ত্ব: স্বাধীন বনাম পরাধীন রূপমূল (HS 2024 Bengali Q1(xvii))
// ---------------------------------------------------------------------------

const free_bound_morpheme = misconception({
  id: "free_bound_morpheme",
  examId: "hs",
  subjectId: "bengali",
  chapterId: "hbn_bhasha",
  topic: "রূপতত্ত্ব (Morphology)",
  topicBn: "রূপতত্ত্ব",
  titleEn: "Confusing স্বাধীন (free) and পরাধীন (bound) রূপমূল",
  titleBn: "স্বাধীন ও পরাধীন রূপমূল গুলিয়ে ফেলা",
  explanationEn: "Treats a suffix such as ‘-ওয়ালা’ or ‘-রা’ as a free morpheme because it carries meaning, though it can never stand alone as a word.",
  explanationBn: "‘-ওয়ালা’ বা ‘-রা’-র মতো প্রত্যয় অর্থ বহন করে বলে তাকে স্বাধীন রূপমূল ভাবা, যদিও সেটি কখনো একা শব্দ হিসেবে বসে না।",
  remedyEn: "Test: can it stand alone as a word? Yes → স্বাধীন রূপমূল (বই, মানুষ). No, it must attach → পরাধীন রূপমূল (-ওয়ালা, -রা, -গুলো).",
  remedyBn: "পরীক্ষা: এটি কি একা শব্দ হিসেবে বসতে পারে? হ্যাঁ → স্বাধীন রূপমূল (বই, মানুষ)। না, অন্য রূপমূলে যুক্ত হতে হয় → পরাধীন রূপমূল (-ওয়ালা, -রা, -গুলো)।",
  reasoningKeywords: {
    en: ["it has a meaning so it is free", "suffix is free", "meaningful so free", "takes endings like", "takes an ending so it is bound", "every morpheme is bound"],
    bn: ["অর্থ আছে তাই স্বাধীন", "প্রত্যয় স্বাধীন", "একা বসে ভেবেছি", "অর্থবহ তাই স্বাধীন", "পরাধীন ভেবেছি", "সব রূপমূলই পরাধীন"],
    banglish: ["ortho ache tai swadhin", "protyoy swadhin", "eka bose bhebechi", "poradhin bhebechi"],
  },
  topicKeywords: ["রূপমূল", "রূপতত্ত্ব", "morpheme", "প্রত্যয়", "rupmul"],
});

const BN_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "rup_1",
    misconception: free_bound_morpheme,
    examSourceBadge: `${HS} · বাংলা Q1(xvii)`,
    promptEn: "‘ওয়ালা’ প্রত্যয়টি হল — (choose the morpheme type)",
    promptBn: "‘ওয়ালা’ প্রত্যয়টি হল —",
    options: [
      ["A", "পরাধীন রূপমূল", "পরাধীন রূপমূল (bound morpheme)", "পরাধীন রূপমূল"],
      ["B", "স্বাধীন রূপমূল", "স্বাধীন রূপমূল (free morpheme)", "স্বাধীন রূপমূল"],
      ["C", "জটিল রূপমূল", "জটিল রূপমূল", "জটিল রূপমূল"],
      ["D", "মিশ্র রূপমূল", "মিশ্র রূপমূল", "মিশ্র রূপমূল"],
    ],
    correct: "A",
    traps: ["B"],
    hintEn: "‘-ওয়ালা’ never stands alone; it must attach (চা-ওয়ালা), so it is a পরাধীন রূপমূল.",
    hintBn: "‘-ওয়ালা’ একা বসে না; অন্য শব্দে যুক্ত হয় (চা-ওয়ালা), তাই পরাধীন রূপমূল।",
    reasoningChips: {
      en: ["It has a meaning so it is free.", "‘ওয়ালা’ cannot stand alone, so it is a bound (পরাধীন) morpheme.", "Suffix is free because it adds meaning."],
      bn: ["অর্থ আছে তাই স্বাধীন রূপমূল।", "‘ওয়ালা’ একা বসে না, তাই পরাধীন রূপমূল।", "প্রত্যয় স্বাধীন ভেবেছি।"],
      banglish: ["ortho ache tai swadhin.", "‘wala’ eka bose na, tai poradhin rupmul.", "protyoy swadhin bhebechi."],
    },
  }),
  mcq({
    id: "rup_2",
    misconception: free_bound_morpheme,
    examSourceBadge: `${BOARD} · ভাষা (রূপতত্ত্ব)`,
    promptEn: "‘বই’ শব্দটি কোন্ ধরনের রূপমূল?",
    promptBn: "‘বই’ শব্দটি কোন্ ধরনের রূপমূল?",
    options: [
      ["A", "পরাধীন রূপমূল", "পরাধীন রূপমূল (bound)", "পরাধীন রূপমূল"],
      ["B", "স্বাধীন রূপমূল", "স্বাধীন রূপমূল (free)", "স্বাধীন রূপমূল"],
      ["C", "শূন্য রূপমূল", "শূন্য রূপমূল", "শূন্য রূপমূল"],
      ["D", "বিভক্তি", "বিভক্তি", "বিভক্তি"],
    ],
    correct: "B",
    traps: ["A"],
    hintEn: "‘বই’ is a complete word by itself, so it is a স্বাধীন রূপমূল.",
    hintBn: "‘বই’ নিজেই পূর্ণ শব্দ, তাই স্বাধীন রূপমূল।",
    reasoningChips: {
      en: ["It takes endings like -টি, so it is bound.", "‘বই’ stands alone as a word, so it is free (স্বাধীন).", "Every morpheme is bound."],
      bn: ["-টি যোগ হয় বলে পরাধীন ভেবেছি।", "‘বই’ একা শব্দ হিসেবে বসে, তাই স্বাধীন রূপমূল।", "সব রূপমূলই পরাধীন ভেবেছি।"],
      banglish: ["-ti jog hoy bole poradhin bhebechi.", "‘boi’ eka bose, tai swadhin rupmul.", "sob rupmul poradhin bhebechi."],
    },
  }),
  mcq({
    id: "rup_3",
    misconception: free_bound_morpheme,
    examSourceBadge: `${BOARD} · ভাষা (রূপতত্ত্ব)`,
    promptEn: "‘ছেলেরা’ শব্দে ‘-রা’ কোন্ ধরনের রূপমূল?",
    promptBn: "‘ছেলেরা’ শব্দে ‘-রা’ কোন্ ধরনের রূপমূল?",
    options: [
      ["A", "স্বাধীন রূপমূল", "স্বাধীন রূপমূল (free)", "স্বাধীন রূপমূল"],
      ["B", "মুক্ত শব্দ", "মুক্ত শব্দ", "মুক্ত শব্দ"],
      ["C", "পরাধীন রূপমূল", "পরাধীন রূপমূল (bound)", "পরাধীন রূপমূল"],
      ["D", "ধাতু", "ধাতু", "ধাতু"],
    ],
    correct: "C",
    traps: ["A"],
    hintEn: "‘-রা’ (plural marker) only appears attached to a noun, so it is পরাধীন.",
    hintBn: "‘-রা’ (বহুবচন চিহ্ন) শুধু বিশেষ্যের সঙ্গে যুক্ত হয়ে বসে, তাই পরাধীন।",
    reasoningChips: {
      en: ["It means plural, so it is meaningful so free.", "‘-রা’ only attaches to a noun, so it is bound (পরাধীন).", "Suffix is free."],
      bn: ["বহুবচন বোঝায় — অর্থবহ তাই স্বাধীন।", "‘-রা’ বিশেষ্যে যুক্ত না হয়ে বসে না, তাই পরাধীন রূপমূল।", "প্রত্যয় স্বাধীন ভেবেছি।"],
      banglish: ["bohubochon bojhay, ortho ache tai swadhin.", "‘-ra’ eka bose na, tai poradhin.", "protyoy swadhin bhebechi."],
    },
  }),
];

// ---------------------------------------------------------------------------
// English — articles & prepositions (HS 2024 English B, Grammar Q(b))
// ---------------------------------------------------------------------------

const ENGLISH_PASSAGE =
  "“I have endeavoured to understand the fundamental truths revealed (iii) me (iv) my father, and feel convinced that there exists (v) divine power that can lift one up from confusion, misery, melancholy and failure and guide one to one's true place.”";

const article_preposition_choice = misconception({
  id: "article_preposition_choice",
  examId: "hs",
  subjectId: "english",
  chapterId: "he_nontextual_grammar",
  topic: "Articles & Prepositions",
  topicBn: "Article ও Preposition",
  titleEn: "Choosing the wrong preposition or article in a fixed pattern",
  titleBn: "নির্দিষ্ট গঠনে ভুল preposition বা article বসানো",
  explanationEn:
    "Writes ‘revealed by me’ / ‘to my father’ (agent and receiver swapped) or ‘the divine power’ for an unspecified, first-mention noun.",
  explanationBn:
    "‘revealed by me’ / ‘to my father’ (কর্তা ও গ্রহীতা উল্টে) লেখা, বা প্রথমবার উল্লেখিত অনির্দিষ্ট বিশেষ্যের আগে ‘the’ বসানো।",
  remedyEn: "‘reveal something TO someone’ (receiver), ‘BY someone’ (agent, in the passive). First mention of a singular countable noun after ‘there exists’ takes ‘a’.",
  remedyBn: "‘reveal something TO someone’ (গ্রহীতা), passive-এ কর্তা ‘BY someone’। ‘there exists’-এর পর প্রথমবার উল্লেখিত একবচন গণনীয় বিশেষ্যে ‘a’।",
  reasoningKeywords: {
    en: ["by me because passive", "to my father because he received", "the because it is special", "god is unique so the", "by and to are the same"],
    bn: ["by আর to এক", "the কারণ বিশেষ", "passive তাই by me", "গ্রহণ করেছেন ভেবে"],
    banglish: ["by ar to ek", "the karon bishesh", "passive tai by me", "grohon korechen bhebe"],
  },
  topicKeywords: ["preposition", "article", "fill in the blanks", "prepositions", "articles"],
});

const EN_QUESTIONS: QuestionItem[] = [
  mcq({
    id: "prep_1",
    misconception: article_preposition_choice,
    examSourceBadge: `${HS} · English B Q(b)(iii)`,
    promptEn: `Fill in blank (iii) with the appropriate preposition: ${ENGLISH_PASSAGE}`,
    promptBn: `শূন্যস্থান (iii)-এ উপযুক্ত preposition বসাও: ${ENGLISH_PASSAGE}`,
    options: [
      ["A", "by", "by", "by"],
      ["B", "to", "to", "to"],
      ["C", "for", "for", "for"],
      ["D", "with", "with", "with"],
    ],
    correct: "B",
    traps: ["A"],
    hintEn: "Truths are revealed TO the receiver (me).",
    hintBn: "সত্য প্রকাশিত হয় গ্রহীতার কাছে — ‘to me’।",
    reasoningChips: {
      en: ["By me because passive.", "Truths are revealed to the receiver: ‘to me’.", "By and to are the same here."],
      bn: ["passive তাই by me।", "সত্য গ্রহীতার কাছে প্রকাশ পায়: ‘to me’।", "by আর to এক ভেবেছি।"],
      banglish: ["passive tai by me.", "grohitar kache prokash pay: to me.", "by ar to ek bhebechi."],
    },
  }),
  mcq({
    id: "prep_2",
    misconception: article_preposition_choice,
    examSourceBadge: `${HS} · English B Q(b)(iv)`,
    promptEn: `Fill in blank (iv) with the appropriate preposition: ${ENGLISH_PASSAGE}`,
    promptBn: `শূন্যস্থান (iv)-এ উপযুক্ত preposition বসাও: ${ENGLISH_PASSAGE}`,
    options: [
      ["A", "to", "to", "to"],
      ["B", "from", "from", "from"],
      ["C", "by", "by", "by"],
      ["D", "of", "of", "of"],
    ],
    correct: "C",
    traps: ["A"],
    hintEn: "The father is the agent of ‘revealed’ (passive): revealed to me BY my father.",
    hintBn: "বাবা ‘revealed’-এর কর্তা (passive): revealed to me BY my father।",
    reasoningChips: {
      en: ["To my father because he received the truths.", "The father did the revealing, so the agent takes ‘by’.", "By and to are the same here."],
      bn: ["বাবা গ্রহণ করেছেন ভেবে ‘to’ লিখেছি।", "বাবা প্রকাশ করেছেন — কর্তা, তাই ‘by’।", "by আর to এক ভেবেছি।"],
      banglish: ["baba grohon korechen bhebe to likhechi.", "baba prokash korechen, karta, tai by.", "by ar to ek bhebechi."],
    },
  }),
  mcq({
    id: "prep_3",
    misconception: article_preposition_choice,
    examSourceBadge: `${HS} · English B Q(b)(v)`,
    promptEn: `Fill in blank (v) with the appropriate article: ${ENGLISH_PASSAGE}`,
    promptBn: `শূন্যস্থান (v)-এ উপযুক্ত article বসাও: ${ENGLISH_PASSAGE}`,
    options: [
      ["A", "a", "a", "a"],
      ["B", "the", "the", "the"],
      ["C", "an", "an", "an"],
      ["D", "no article", "no article", "কোনো article নয়"],
    ],
    correct: "A",
    traps: ["B", "C"],
    hintEn: "‘there exists a divine power’: first mention, singular, and ‘divine’ begins with a consonant sound.",
    hintBn: "‘there exists a divine power’: প্রথম উল্লেখ, একবচন, আর ‘divine’ ব্যঞ্জনধ্বনি দিয়ে শুরু।",
    reasoningChips: {
      en: ["God is unique so the.", "First mention of a singular noun with a consonant sound: ‘a divine power’.", "Used ‘an’ before divine."],
      bn: ["the কারণ বিশেষ — ঈশ্বর একজনই।", "প্রথম উল্লেখ, একবচন, ব্যঞ্জনধ্বনি: ‘a divine power’।", "divine-এর আগে an বসিয়েছি।"],
      banglish: ["the karon bishesh.", "prothom ullekh, ekbochon: a divine power.", "divine er age an boshiyechi."],
    },
  }),
];

export const HS_MISCONCEPTIONS: MisconceptionDef[] = [
  principal_value_range,
  det_scalar_power,
  magnetic_force_angle,
  sn1_sn2_order,
  sex_chromosome_syndromes,
  schema_vs_instance,
  free_bound_morpheme,
  article_preposition_choice,
];

export const HS_QUESTIONS: QuestionItem[] = [
  ...MATH_QUESTIONS,
  ...PHYSICS_QUESTIONS,
  ...CHEM_QUESTIONS,
  ...BIO_QUESTIONS,
  ...CS_QUESTIONS,
  ...BN_QUESTIONS,
  ...EN_QUESTIONS,
];
