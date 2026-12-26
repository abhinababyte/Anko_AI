/**
 * Per-subject official syllabus manifest (অঙ্ক AI V2, Part 2).
 *
 * One entry per (exam, subject) pair in `EXAM_SUBJECTS` (20 in all). Each entry names:
 *  - the clean per-subject PDF that `bun run build:syllabi` cuts from `Questions & Syllabus/`
 *    into `data/syllabi/<examId>-<subjectId>.pdf` (Class X only for Madhyamik, Class XII only
 *    for HS, full Class XI + XII for WBJEE and NEET);
 *  - the exact source pages it keeps, and how mixed boundary pages are cropped;
 *  - a structured bilingual markdown summary (official chapters, exam focus, misconception
 *    rules) that Geniffy `memories.addFile()` can learn from instantly as UTF-8 text, instead
 *    of parsing large scanned / legacy-font PDFs.
 *
 * Page numbers are 1-based pages of the source PDF. Crop bands are in PDF user units
 * (origin bottom-left), measured with pdf.js text positions on the source pages.
 */
import { MISCONCEPTIONS } from "./bank.js";
import {
  EXAM_META,
  SUBJECT_META,
  chaptersFor,
  examSubjectPairs,
  type ExamId,
  type SubjectId,
} from "./taxonomy.js";

export type SyllabusClassScope = "Class X only" | "Class XII only" | "Class XI + XII";

/** One kept source page; `keep` crops it to a horizontal band (the rest is cut and whited out). */
export interface SyllabusPageSlice {
  page: number;
  keep?: { yMin: number; yMax: number };
  /** Why a band was cropped (shown in the build log). */
  note?: string;
}

export interface SyllabusSource {
  /** Path of the official PDF, relative to the repository root. */
  file: string;
  pages: SyllabusPageSlice[];
}

export interface SyllabusEntry {
  examId: ExamId;
  subjectId: SubjectId;
  pdfFilename: string;
  pdfRelativePath: string;
  titleEn: string;
  titleBn: string;
  classScope: SyllabusClassScope;
  /** Citation of the official PDF (and the pages kept) in `Questions & Syllabus/`. */
  sourcePaperLabel: string;
  source: SyllabusSource;
  /** Clean bilingual markdown summary for `memories.addFile()`. */
  syllabusSummaryMd: string;
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------

const QS = "Questions & Syllabus";
const WBBSE_FILE = `${QS}/Secondary(Madhyamik-WBBSE) Syllabus/WBBSE Syllabus IX & X - 2025 । Sciencetips.in.pdf`;
const HS_DIR = `${QS}/HS(WBCHSE) Syllabus`;
const WBJEE_DIR = `${QS}/WBJEE Syllabus`;
const NEET_FILE = `${QS}/NEET Syllabus/NEET Syllabus.pdf`;

const range = (a: number, b: number): SyllabusPageSlice[] =>
  Array.from({ length: b - a + 1 }, (_, i) => ({ page: a + i }));

interface SourceDef {
  source: SyllabusSource;
  label: string;
}

/** Inclusive page spans as "pp. 58–74" / "pp. 5–8, 10–11". */
function pageSpan(pages: SyllabusPageSlice[]): string {
  const nums = pages.map((p) => p.page);
  const parts: string[] = [];
  for (let i = 0; i < nums.length; ) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j]! + 1) j++;
    parts.push(i === j ? `${nums[i]}` : `${nums[i]}–${nums[j]}`);
    i = j + 1;
  }
  return `${nums.length === 1 ? "p." : "pp."} ${parts.join(", ")}`;
}

function wbbse(pages: SyllabusPageSlice[], subjectEn: string): SourceDef {
  return {
    source: { file: WBBSE_FILE, pages },
    label: `WBBSE · Secondary Curricula and Syllabi, Classes IX & X (2025, Sciencetips.in) · ${subjectEn} · Class X section, ${pageSpan(pages)} — ${WBBSE_FILE}`,
  };
}

function hs(file: string, pages: SyllabusPageSlice[], subjectEn: string): SourceDef {
  const path = `${HS_DIR}/${file}`;
  return {
    source: { file: path, pages },
    label: `WBCHSE · Syllabus for Classes XI and XII (semester system) · ${subjectEn} · Class XII (Semester III + IV), ${pageSpan(pages)} — ${path}`,
  };
}

function whole(file: string, count: number, label: string, pages?: SyllabusPageSlice[]): SourceDef {
  const kept = pages ?? range(1, count);
  return { source: { file, pages: kept }, label: `${label}, ${pageSpan(kept)} — ${file}` };
}

const SOURCES: Record<string, SourceDef | undefined> = {
  // Madhyamik — WBBSE 148-page IX & X book; every subject has a Class IX block followed by a
  // Class X block (Bengali-medium and English-medium versions). Only the Class X block is kept;
  // all its boundaries fall on whole pages, so no page needs cropping.
  "madhyamik-bengali": wbbse(range(15, 21), "Bengali (বাংলা)"),
  "madhyamik-english": wbbse(range(33, 40), "English"),
  "madhyamik-mathematics": wbbse(range(58, 74), "Mathematics (গণিত)"),
  "madhyamik-physical_science": wbbse(range(84, 89), "Physical Science & Environment"),
  "madhyamik-life_science": wbbse(range(100, 107), "Life Science & Environment"),
  "madhyamik-history": wbbse(range(118, 125), "History & Environment"),
  "madhyamik-geography": wbbse(range(138, 147), "Geography & Environment"),

  // HS — WBCHSE semester syllabi; Class XI = Semester I + II, Class XII = Semester III + IV.
  "hs-mathematics": hs("Math HS Syllabus.pdf", range(7, 11), "Mathematics"),
  "hs-physics": hs("Physics HS Syllabus.pdf", range(10, 17), "Physics"),
  "hs-chemistry": hs(
    "Chemistry HS Syllabus.pdf",
    [
      ...range(5, 8),
      { page: 10, keep: { yMin: 0, yMax: 648 }, note: "top of page closes the preceding practical list" },
      { page: 11 },
    ],
    "Chemistry"
  ),
  "hs-biology": hs("Biology HS Syllabus.pdf", range(6, 10), "Biological Science"),
  "hs-computer_science": hs("CSE HS Syllabus.pdf", [...range(7, 11), ...range(14, 15)], "Computer Science"),
  "hs-bengali": hs(
    "bengali HS Syllabus.pdf",
    // scanned pages: 8–9 Sem III/IV course tables, 10–13 দ্বাদশ শ্রেণি units, 15–16 দ্বাদশ শ্রেণি project (14 is একাদশ)
    [...range(8, 13), ...range(15, 16)],
    "Bengali A (বাংলা ক)"
  ),
  "hs-english": hs(
    "English HS Syllabus.pdf",
    [
      { page: 5 },
      { page: 9, keep: { yMin: 0, yMax: 312 }, note: "top of page closes the preceding semester's writing unit + project" },
      ...range(10, 12),
    ],
    "English B"
  ),

  // WBJEE — Appendix 7 of the WBJEE Information Bulletin; full Class XI + XII.
  "wbjee-mathematics": whole(
    `${WBJEE_DIR}/WBJEE Math Syllabus.pdf`,
    2,
    "WBJEEB · WBJEE Information Bulletin, Appendix 7 (Syllabus) · Mathematics",
    [{ page: 1 }, { page: 2, keep: { yMin: 266, yMax: 842 }, note: "bottom of page starts the PHYSICS syllabus" }]
  ),
  "wbjee-physics": whole(`${WBJEE_DIR}/WBJEE Physics Syllabus.pdf`, 2, "WBJEEB · WBJEE Information Bulletin, Appendix 7 (Syllabus) · Physics"),
  "wbjee-chemistry": whole(
    `${WBJEE_DIR}/WBJEE Chemistry Syllabus.pdf`,
    4,
    "WBJEEB · WBJEE Information Bulletin, Appendix 7 (Syllabus) · Chemistry"
  ),

  // NEET — NMC syllabus for NEET (UG) 2025; pp. 1–3 are the covering notice (not subject syllabus).
  "neet-physics": whole(NEET_FILE, 0, "NMC / NTA · Syllabus for NEET (UG) 2025 · Physics", range(4, 8)),
  "neet-chemistry": whole(NEET_FILE, 0, "NMC / NTA · Syllabus for NEET (UG) 2025 · Chemistry", range(9, 14)),
  "neet-biology": whole(NEET_FILE, 0, "NMC / NTA · Syllabus for NEET (UG) 2025 · Biology", range(15, 18)),
};

// ---------------------------------------------------------------------------
// Exam focus (from the same official documents)
// ---------------------------------------------------------------------------

const CLASS_SCOPE: Record<ExamId, SyllabusClassScope> = {
  madhyamik: "Class X only",
  hs: "Class XII only",
  wbjee: "Class XI + XII",
  neet: "Class XI + XII",
};

const SCOPE_BN: Record<SyllabusClassScope, string> = {
  "Class X only": "শুধু দশম শ্রেণি",
  "Class XII only": "শুধু দ্বাদশ শ্রেণি",
  "Class XI + XII": "একাদশ + দ্বাদশ শ্রেণি",
};

/** HS Class XII marks per subject: [Sem III theory, Sem IV theory, practical/project label, marks]. */
const HS_MARKS: Partial<Record<SubjectId, [number, number, "Practical" | "Project", number]>> = {
  mathematics: [40, 40, "Project", 20],
  physics: [35, 35, "Practical", 30],
  chemistry: [35, 35, "Practical", 30],
  biology: [35, 35, "Practical", 30],
  computer_science: [35, 35, "Practical", 30],
  bengali: [40, 40, "Project", 20],
  english: [40, 40, "Project", 20],
};

function examFocus(examId: ExamId, subjectId: SubjectId): { en: string[]; bn: string[] } {
  switch (examId) {
    case "madhyamik":
      return {
        en: [
          "Board: WBBSE Madhyamik Pariksha (Class X). Three summative evaluations (40 + 40 + 90 marks) plus 10 marks of internal formative evaluation each; the third summative / selection test follows the Madhyamik pattern.",
          "Question types: MCQ (1 mark), very short answer (VSA, 1 mark), short answer (SA, 2 marks) and long answer (LA) questions, set chapter-wise from the Class X units below.",
        ],
        bn: [
          "পর্ষদ: পশ্চিমবঙ্গ মধ্যশিক্ষা পর্ষদ, মাধ্যমিক পরীক্ষা (দশম শ্রেণি)। তিনটি পর্যায়ক্রমিক মূল্যায়ন (৪০ + ৪০ + ৯০ নম্বর) এবং প্রতিটিতে ১০ নম্বরের প্রস্তুতিকালীন মূল্যায়ন; তৃতীয় পর্যায়ক্রমিক / নির্বাচনী পরীক্ষা মাধ্যমিকের ধাঁচে।",
          "প্রশ্নের ধরন: বহুবিকল্পভিত্তিক (MCQ, ১ নম্বর), অতিসংক্ষিপ্ত (VSA, ১ নম্বর), সংক্ষিপ্ত (SA, ২ নম্বর) ও দীর্ঘ উত্তরভিত্তিক প্রশ্ন — নিচের দশম শ্রেণির অধ্যায় থেকে।",
        ],
      };
    case "hs": {
      const [s3, s4, kind, extra] = HS_MARKS[subjectId] ?? [40, 40, "Project", 20];
      const kindBn = kind === "Practical" ? "ব্যবহারিক" : "প্রকল্প";
      return {
        en: [
          `Board: WBCHSE Higher Secondary, semester system. Class XII = Semester III (${s3} marks, MCQ-type OMR paper) + Semester IV (${s4} marks, short and long answer questions) + ${kind} (${extra} marks).`,
          "Only Class XII (Semester III + IV) units are examined in the HS final; the units below follow the official Class XII course tables.",
        ],
        bn: [
          `পর্ষদ: পশ্চিমবঙ্গ উচ্চমাধ্যমিক শিক্ষা সংসদ, সেমিস্টার পদ্ধতি। দ্বাদশ শ্রেণি = তৃতীয় সেমিস্টার (${s3} নম্বর, MCQ ধরনের OMR প্রশ্ন) + চতুর্থ সেমিস্টার (${s4} নম্বর, সংক্ষিপ্ত ও রচনাধর্মী প্রশ্ন) + ${kindBn} (${extra} নম্বর)।`,
          "উচ্চমাধ্যমিকে শুধু দ্বাদশ শ্রেণির (তৃতীয় + চতুর্থ সেমিস্টার) একক থেকে প্রশ্ন আসে; নিচের অধ্যায়গুলি সরকারি দ্বাদশ শ্রেণির তালিকা অনুযায়ী।",
        ],
      };
    }
    case "wbjee":
      return {
        en: [
          "Exam: West Bengal Joint Entrance Examination (WBJEEB), OMR-based MCQs over the full Class XI + XII syllabus.",
          `Category I (1 mark, −1/4 for a wrong answer), Category II (2 marks, −1/2) and Category III (2 marks, one or more correct options, no negative marking). ${
            subjectId === "mathematics" ? "Mathematics is Paper I." : "Physics and Chemistry share Paper II."
          }`,
        ],
        bn: [
          "পরীক্ষা: পশ্চিমবঙ্গ জয়েন্ট এন্ট্রান্স (WBJEEB) — একাদশ + দ্বাদশ শ্রেণির পূর্ণ পাঠ্যসূচি থেকে OMR-ভিত্তিক MCQ।",
          `ক্যাটাগরি I (১ নম্বর, ভুলে −১/৪), ক্যাটাগরি II (২ নম্বর, ভুলে −১/২), ক্যাটাগরি III (২ নম্বর, এক বা একাধিক সঠিক বিকল্প, নেগেটিভ নেই)। ${
            subjectId === "mathematics" ? "গণিত প্রথম পত্র।" : "পদার্থবিদ্যা ও রসায়ন দ্বিতীয় পত্রে।"
          }`,
        ],
      };
    case "neet":
      return {
        en: [
          "Exam: NEET (UG), conducted by NTA on the NMC syllabus — full Class XI + XII.",
          `Single-correct MCQs, +4 for a correct answer and −1 for a wrong one. ${
            subjectId === "biology" ? "Biology (Botany + Zoology) is half the paper." : "Physics and Chemistry are a quarter of the paper each."
          }`,
        ],
        bn: [
          "পরীক্ষা: NEET (UG) — NTA পরিচালিত, NMC পাঠ্যসূচি অনুযায়ী একাদশ + দ্বাদশ শ্রেণির সম্পূর্ণ সিলেবাস।",
          `একটি সঠিক উত্তরের MCQ; সঠিক উত্তরে +৪, ভুলে −১। ${
            subjectId === "biology" ? "জীববিদ্যা (উদ্ভিদ + প্রাণী) প্রশ্নপত্রের অর্ধেক।" : "পদার্থবিদ্যা ও রসায়ন প্রত্যেকে প্রশ্নপত্রের এক-চতুর্থাংশ।"
          }`,
        ],
      };
  }
}

// ---------------------------------------------------------------------------
// Summaries
// ---------------------------------------------------------------------------

function titlesFor(examId: ExamId, subjectId: SubjectId) {
  const exam = EXAM_META[examId];
  const subject = SUBJECT_META[subjectId];
  // the WBJEE board is "WBJEEB": naming both reads as a typo
  const label = exam.board.startsWith(exam.shortEn) ? exam.shortEn : `${exam.board} ${exam.shortEn}`;
  return {
    titleEn: `${label} · ${subject.nameEn} — Official Syllabus (${CLASS_SCOPE[examId]})`,
    titleBn: `${exam.shortBn} · ${subject.nameBn} — সরকারি পাঠ্যসূচি (${SCOPE_BN[CLASS_SCOPE[examId]]})`,
  };
}

function buildSummary(examId: ExamId, subjectId: SubjectId, label: string, pdfRelativePath: string): string {
  const exam = EXAM_META[examId];
  const subject = SUBJECT_META[subjectId];
  const { titleBn } = titlesFor(examId, subjectId);
  const scope = CLASS_SCOPE[examId];
  const focus = examFocus(examId, subjectId);
  const chapters = chaptersFor(examId, subjectId);
  const traps = Object.values(MISCONCEPTIONS).filter((m) => m.examId === examId && m.subjectId === subjectId);

  const out: string[] = [
    // board + exam, as first uploaded: the upload's id is a hash of this text, so rewording the
    // heading would add a second copy of the file to the shared space. The UI shows titlesFor() instead.
    `# ${exam.board} ${exam.shortEn} · ${subject.nameEn} — Official Syllabus (${CLASS_SCOPE[examId]})`,
    `## ${titleBn}`,
    "",
    `- **Exam / পরীক্ষা:** ${exam.nameEn} — ${exam.nameBn}`,
    `- **Subject / বিষয়:** ${subject.nameEn} — ${subject.nameBn}`,
    `- **Scope / পরিধি:** ${scope} — ${SCOPE_BN[scope]}`,
    `- **Official source / সরকারি উৎস:** ${label}`,
    `- **Clean PDF / পিডিএফ:** \`${pdfRelativePath}\``,
    "",
    "### Exam focus / পরীক্ষার ধরন",
    ...focus.en.map((l) => `- ${l}`),
    ...focus.bn.map((l) => `- ${l}`),
    "",
    `### Official chapters (${scope}) / সরকারি অধ্যায়`,
    ...chapters.map((c) => `${c.order}. ${c.titleEn} — ${c.titleBn}`),
    "",
    "### Misconception rules / ভুল ধারণা ও নিয়ম",
  ];
  if (!traps.length) out.push("- (No tracked misconception for this subject yet.)");
  for (const m of traps) {
    out.push(
      "",
      `#### ${m.titleEn} — ${m.titleBn}`,
      `- **Chapter / অধ্যায়:** ${m.chapterTitleEn} — ${m.chapterTitleBn}`,
      `- **Trap:** ${m.explanationEn}`,
      `- **ভুল ধারণা:** ${m.explanationBn}`,
      `- **Rule:** ${m.remedyEn}`,
      `- **নিয়ম:** ${m.remedyBn}`,
      `- **Mastery check / আয়ত্তের শর্ত:** ${m.masteryTarget} consecutive correct answers with the right method retire this trap — পরপর ${m.masteryTarget}টি সঠিক উত্তর (সঠিক পদ্ধতিসহ)।`
    );
  }
  return out.join("\n") + "\n";
}

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------

export const SYLLABI: SyllabusEntry[] = examSubjectPairs().map(({ examId, subjectId }) => {
  const key = `${examId}-${subjectId}`;
  const def = SOURCES[key];
  if (!def) throw new Error(`syllabus: no official source mapped for ${key}`);
  const pdfFilename = `${key}.pdf`;
  const pdfRelativePath = `data/syllabi/${pdfFilename}`;
  return {
    examId,
    subjectId,
    pdfFilename,
    pdfRelativePath,
    ...titlesFor(examId, subjectId),
    classScope: CLASS_SCOPE[examId],
    sourcePaperLabel: def.label,
    source: def.source,
    syllabusSummaryMd: buildSummary(examId, subjectId, def.label, pdfRelativePath),
  };
});

const BY_PAIR = new Map(SYLLABI.map((s) => [`${s.examId}-${s.subjectId}`, s]));

export function syllabusFor(examId: ExamId, subjectId: SubjectId): SyllabusEntry | undefined {
  return BY_PAIR.get(`${examId}-${subjectId}`);
}

export function syllabiForExam(examId: ExamId): SyllabusEntry[] {
  return SYLLABI.filter((s) => s.examId === examId);
}

/** Path of the batch-wide reference markdown generated from this manifest. */
export const MULTI_EXAM_SYLLABUS_MD = "data/anko_multi_exam_syllabus.md";

/** All 20 summaries as one markdown document (the batch-wide Geniffy reference). */
export function buildMultiExamSyllabusMd(): string {
  const head = [
    "# অঙ্ক AI — Multi-Exam Batch Syllabus Reference",
    "## Madhyamik (Class X) · HS Science (Class XII) · WBJEE · NEET UG",
    "",
    "Generated by `bun run build:syllabi` from `src/curriculum/syllabus.ts`. Each section summarises one",
    "official per-subject syllabus PDF under `data/syllabi/` (Madhyamik = Class X only, HS = Class XII only,",
    "WBJEE / NEET = Class XI + XII) and the misconception rules the tutor tracks for it.",
    "",
  ];
  return [...head, ...SYLLABI.map((s) => s.syllabusSummaryMd.replace(/^# /, "---\n\n# "))].join("\n");
}
