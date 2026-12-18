/**
 * Synthetic cohort (TEST DATA ONLY — fictional students and teachers, no real people).
 *
 * 15 students across the four exams: Madhyamik 5 (arjun starts empty for the 4-step demo),
 * HS Science 4, WBJEE 3, NEET 3. Together their histories touch all 20 (exam, subject)
 * pairs, use all three reasoning styles, sit 1–10 days before the reference date, and
 * include mastered traps. Rohan's history is pinned: tests expect bracket_expansion_power
 * mastered and adding_denominators + quadratic_missing_root active for him.
 */
import { findQuestion } from "./bank.js";
import type { ExamId } from "./taxonomy.js";
import type { AttemptRecord, Language, ReasoningLanguage, StudentProfile, StudentRecord, TeacherProfile } from "./types.js";

export const BATCH_ID = "madhyamik_2026";

/** Dates in the seed history are "N days before" this date unless a caller passes another. */
export const COHORT_REFERENCE_DATE = "2026-12-12";

/** The four interactive demo accounts. arjun starts empty for the 4-step demo. */
export const PRIMARY_DEMO_IDS = ["arjun", "priya", "rohan", "ananya"] as const;

/** Display labels kept on `exam` for the UI and existing tests. */
export const EXAM_LABEL: Record<ExamId, string> = {
  madhyamik: "Madhyamik (Class X)",
  hs: "HS Science (Class XII)",
  wbjee: "WBJEE (Engineering)",
  neet: "NEET UG (Medical)",
};

/** [days before reference date, questionId, the student's literal answer, their literal reasoning] */
type HistoryRow = [daysAgo: number, questionId: string, answer: string, reasoning: string];

interface CohortSeed {
  id: string;
  name: string;
  examId: ExamId;
  language: Language;
  /** language the student usually reasons in (EN / বাংলা / Banglish) */
  reasoningStyle: ReasoningLanguage;
  history: HistoryRow[];
}

export const COHORT: CohortSeed[] = [
  // ---------------- Madhyamik (5) ----------------
  { id: "arjun", name: "Arjun Sen", examId: "madhyamik", language: "en", reasoningStyle: "en", history: [] },
  {
    id: "priya",
    name: "Priya Chatterjee",
    examId: "madhyamik",
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [8, "samas_2", "কর্মধারয়", "কৃত্তিই বাস — কর্মধারয় ভেবেছি।"],
      [6, "hist_2", "1857", "বিশ্ববিদ্যালয়ের বছরেই, ১৮৫৭।"],
      [4, "frac_1", "2/5", "হর ২ আর ৩ যোগ করে ৫ করেছি, লব ১+১=২।"],
      [3, "alg_1", "3x - 4", "বন্ধনীর বাইরে মাইনাস শুধু প্রথম পদের সাথে গুণ করেছিলাম।"],
      [2, "frac_2", "2/10", "আবার হরে হর যোগ করে ফেলেছি।"],
      [1, "alg_2", "4a + 5", "-(3a - 5) = -3a + 5, তাই 4a + 5।"],
    ],
  },
  {
    id: "rohan",
    name: "Rohan Das",
    examId: "madhyamik",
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
    examId: "madhyamik",
    language: "en",
    reasoningStyle: "en",
    history: [
      [7, "tense_2", "The teacher asked Sachin what he has written.", "I kept has written, the present perfect stays."],
      [5, "geo_3", "perigee", "Perigee means far, so the farthest Moon is perigee."],
      [4, "alg_1", "3x - 4", "Kept -4 as minus when removing brackets."],
      [2, "alg_3", "5y - 6", "Didn't change the sign of -6 again."],
      [1, "trig_1", "√3/2", "Thought sin 30 is root 3 by 2."],
    ],
  },
  {
    id: "sourav",
    name: "Sourav Ghosh",
    examId: "madhyamik",
    language: "en",
    reasoningStyle: "en",
    history: [
      [10, "gas_1", "0.7", "I used celsius: put T = 7 straight into PV = nRT, did not add 273."],
      [9, "frac_2", "2/10", "I added the denominators 4+6=10."],
      [8, "gas_2", "76", "T1 = 273 K and T2 = 300 K, so P2 = 76 × 273 × 300 / (273 × 300) = 76 cmHg."],
      [7, "gas_3", "546", "T2 = 273 + 273 = 546 K, so V2 = 273 × 546/273 = 546 cm³."],
      [6, "frac_3", "3/8", "Added the bottom numbers 3 and 5."],
      [5, "mendel_2", "3:1", "The F2 ratio is 3:1, so I used 3:1."],
      [3, "iden_2", "x² + 9", "Square of x is x² and square of 3 is 9."],
    ],
  },

  // ---------------- HS Science (4) ----------------
  {
    id: "debjit",
    name: "Debjit Saha",
    examId: "hs",
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [9, "det_1", "k|A|", "k একবার বেরোয়, তাই k|A|।"],
      [5, "rup_1", "স্বাধীন রূপমূল", "অর্থ আছে তাই স্বাধীন রূপমূল।"],
      [2, "det_2", "15", "নির্ণায়ককে k দিয়ে গুণ করেছি: 15।"],
    ],
  },
  {
    id: "ishita",
    name: "Ishita Banerjee",
    examId: "hs",
    language: "en",
    reasoningStyle: "en",
    history: [
      [8, "mf_1", "0°", "Along the field gives maximum force, so θ = 0°."],
      [6, "sn_1", "1-chloroheptane", "Least crowded is fastest, so the primary chloride."],
      [4, "mf_2", "0", "θ = 0°, sin 0° = 0, so F = 0."],
      [2, "sn_2", "CH3Cl", "SN2 is a back-side attack; least hindered CH3Cl is fastest."],
    ],
  },
  {
    id: "riya",
    name: "Riya Dutta",
    examId: "hs",
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [10, "sx_1", "XXX", "টার্নারে X বেশি, তাই XXX।"],
      [6, "prep_1", "by", "passive তাই by me।"],
      [3, "sx_3", "47", "টার্নারে X বেশি, তাই 47।"],
    ],
  },
  {
    id: "rahul",
    name: "Rahul Mondal",
    examId: "hs",
    language: "en",
    reasoningStyle: "banglish",
    history: [
      [10, "db_1", "schema", "schema mane data bhebechi."],
      [7, "pv_1", "5π/6", "sin inverse ar sin kete jay, tai 5π/6."],
      [5, "db_2", "schema", "table-column er sthayi naksha holo schema."],
      [3, "db_3", "instance", "shudhu row bodleche, tai instance."],
    ],
  },

  // ---------------- WBJEE (3) ----------------
  {
    id: "tanisha",
    name: "Tanisha Bose",
    examId: "wbjee",
    language: "en",
    reasoningStyle: "en",
    history: [
      [6, "ac_1", "220cos(100πt)", "220 is the peak, so 220 cos(100πt)."],
      [4, "rel_2", "8", "Used 2 to the n: 2³ = 8."],
      [2, "ac_2", "325", "Peak = √2 × 230 ≈ 325 V."],
    ],
  },
  {
    id: "arnab",
    name: "Arnab Mukherjee",
    examId: "wbjee",
    language: "en",
    reasoningStyle: "banglish",
    history: [
      [7, "uc_1", "ABC", "prottek ta ekta kore, bhagabhagi dhorini."],
      [4, "ac_3", "10", "10 i RMS, root 2 bhule."],
      [3, "uc_3", "2", "8 × 1/8 + 1 = 2."],
    ],
  },
  {
    id: "moumita",
    name: "Moumita Pal",
    examId: "wbjee",
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [8, "rel_1", "2^(n^2)", "সব সম্বন্ধের সূত্র 2^(n²) বসিয়েছি।"],
      [5, "uc_2", "14", "৮ কোণ আর ৬ তল = 14।"],
      [2, "rel_3", "512", "কর্ণ জোড় বাদ দিইনি, তাই 512।"],
    ],
  },

  // ---------------- NEET (3) ----------------
  {
    id: "subham",
    name: "Subham Halder",
    examId: "neet",
    language: "en",
    reasoningStyle: "banglish",
    history: [
      [5, "spec_1", "A-I, B-II, C-III, D-IV", "boro laf e beshi wavelength bhebe A-I … D-IV."],
      [3, "mole_1", "4 g of helium", "4 gram mane 4 mole bhebechi."],
      [2, "spec_2", "lyman", "lyman e ΔE sobcheye beshi, tai λ shortest."],
    ],
  },
  {
    id: "payel",
    name: "Payel Sarkar",
    examId: "neet",
    language: "bn",
    reasoningStyle: "bn",
    history: [
      [9, "enz_1", "feedback inhibition", "ফিডব্যাক ভেবেছি।"],
      [6, "mole_2", "4", "৪ গ্রাম মানে ৪ মোল।"],
      [4, "spec_3", "Q", "শক্তি বেশি তরঙ্গদৈর্ঘ্য বেশি, তাই Q।"],
    ],
  },
  {
    id: "nandini",
    name: "Nandini Ghosh",
    examId: "neet",
    language: "en",
    reasoningStyle: "en",
    history: [
      [10, "enz_2", "km unchanged vmax decreases", "Vmax decreases because the enzyme is blocked, so it is non-competitive."],
      [7, "enz_1", "competitive inhibition", "Malonate looks like succinate and competes for the active site."],
      [5, "enz_3", "competitive", "Excess substrate wins back the active site, so it is competitive."],
      [2, "spec_2", "brackett", "Smallest jumps give the shortest wavelength, so Brackett."],
    ],
  },
];

export const STUDENT_PROFILES: Record<string, StudentProfile> = Object.fromEntries(
  COHORT.map(({ id, name, examId, language }) => [id, { id, name, exam: EXAM_LABEL[examId], examId, language }])
);

/** Usual reasoning language per student (for the teacher view). */
export const REASONING_STYLE: Record<string, ReasoningLanguage> = Object.fromEntries(
  COHORT.map((s) => [s.id, s.reasoningStyle])
);

/** Allowlisted teacher accounts (wired into auth in Part 3). */
export const TEACHER_PROFILES: Record<string, TeacherProfile> = {
  teacher: { id: "teacher", name: "Batch Teacher", nameBn: "ব্যাচ শিক্ষক" },
  anirban: { id: "anirban", name: "Anirban Sir", nameBn: "অনির্বাণ স্যার" },
  mousumi: { id: "mousumi", name: "Mousumi Ma'am", nameBn: "মৌসুমী ম্যাম" },
  subhajit: { id: "subhajit", name: "Subhajit Sir", nameBn: "শুভজিৎ স্যার" },
};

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
        examId: q.examId,
        subjectId: q.subjectId,
        chapterId: q.chapterId,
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
      exam: EXAM_LABEL[seed.examId],
      examId: seed.examId,
      batchId: BATCH_ID,
      language: seed.language,
      misconceptions,
      attempts,
    };
  }
  return out;
}
