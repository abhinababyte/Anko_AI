/**
 * Builds the 20 per-subject official syllabus PDFs + the batch syllabus markdown.
 *
 *   bun run build:syllabi
 *
 * For every (exam, subject) in src/curriculum/syllabus.ts:
 *   data/syllabi/<examId>-<subjectId>.pdf  =  a provenance cover page
 *                                           + the exact kept pages of the official PDF in
 *                                             `Questions & Syllabus/` (copied with pdf-lib, unaltered)
 * Mixed boundary pages are cropped: the page box is shrunk to the kept band and the cut band is
 * whited out, so neither viewers nor text extraction show the other class / subject.
 *
 * Also regenerates data/anko_multi_exam_syllabus.md and the generated batch-reference section of
 * data/madhyamik_math_syllabus.md (the legacy maths units above it are left untouched).
 *
 * Output is deterministic (fixed document dates), so the files hash the same on every run.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import {
  MULTI_EXAM_SYLLABUS_MD,
  SYLLABI,
  buildMultiExamSyllabusMd,
  type SyllabusEntry,
} from "../src/curriculum/syllabus.js";
import { EXAM_META, SUBJECT_META } from "../src/curriculum/taxonomy.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "data", "syllabi");
const FIXED_DATE = new Date("2026-12-12T00:00:00+05:30");
const MATH_MD = path.join(ROOT, "data", "madhyamik_math_syllabus.md");
const GEN_BEGIN = "<!-- BEGIN GENERATED: anko multi-exam batch reference (bun run build:syllabi) -->";
const GEN_END = "<!-- END GENERATED -->";

/** Standard-14 fonts only encode WinAnsi: keep the cover in plain Latin text. */
function ascii(s: string): string {
  return s
    .replace(/।/g, "|")
    .replace(/[–—]/g, "-")
    .replace(/·/g, "-")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function drawCover(page: PDFPage, s: SyllabusEntry, regular: PDFFont, bold: PDFFont, keptPages: number) {
  const { width, height } = page.getSize();
  const margin = 56;
  const maxW = width - margin * 2;
  let y = height - 72;
  const ink = rgb(0.11, 0.12, 0.14);
  const muted = rgb(0.38, 0.4, 0.45);
  const accent = rgb(0.85, 0.42, 0.13);

  const text = (t: string, font: PDFFont, size: number, color = ink, gap = 6) => {
    for (const l of wrap(ascii(t), font, size, maxW)) {
      page.drawText(l, { x: margin, y, size, font, color });
      y -= size + gap;
    }
  };

  page.drawRectangle({ x: margin, y: y + 18, width: 48, height: 4, color: accent });
  text("Anko AI - Official Syllabus Extract", bold, 11, muted, 14);
  const exam = EXAM_META[s.examId];
  text(`${exam.board} ${exam.shortEn}`, bold, 26, ink, 10);
  text(SUBJECT_META[s.subjectId].nameEn, bold, 22, ink, 18);
  text(`Scope: ${s.classScope}`, bold, 13, accent, 22);

  text("Source document", bold, 11, muted, 6);
  text(s.sourcePaperLabel, regular, 10, ink, 4);
  y -= 14;
  text("What this file contains", bold, 11, muted, 6);
  text(
    `${keptPages} page(s) copied unaltered from the official PDF above, in source order. Pages outside the scope ` +
      `shown here were left out; where one source page also carried another section, only the in-scope band of ` +
      `that page is kept (cropped and the rest whited out).`,
    regular,
    10,
    ink,
    4
  );
  const cropped = s.source.pages.filter((p) => p.keep);
  for (const p of cropped) text(`- Source page ${p.page}: cropped (${p.note ?? "mixed page"}).`, regular, 10, ink, 4);
  y -= 14;
  text(
    "Prepared for the Anko AI adaptive tutor (Studio1 Buildathon 2026). The official syllabus of the board / " +
      "examining body remains the authoritative reference.",
    regular,
    9,
    muted,
    4
  );
  page.drawText(ascii(s.pdfRelativePath), { x: margin, y: 40, size: 8, font: regular, color: muted });
}

async function buildOne(s: SyllabusEntry, cache: Map<string, PDFDocument>): Promise<{ pages: number; bytes: number }> {
  let src = cache.get(s.source.file);
  if (!src) {
    src = await PDFDocument.load(readFileSync(path.join(ROOT, s.source.file)), { ignoreEncryption: true });
    cache.set(s.source.file, src);
  }
  const total = src.getPageCount();
  for (const p of s.source.pages) {
    if (p.page < 1 || p.page > total) throw new Error(`${s.pdfFilename}: page ${p.page} outside 1..${total} of ${s.source.file}`);
  }

  const doc = await PDFDocument.create();
  doc.setTitle(`${s.titleEn} | ${s.titleBn}`);
  doc.setSubject(s.sourcePaperLabel);
  doc.setAuthor("Anko AI (অঙ্ক AI) - extract of the official syllabus");
  doc.setKeywords([s.examId, s.subjectId, s.classScope, "syllabus"]);
  doc.setCreator("scripts/build-syllabi.ts");
  doc.setProducer("pdf-lib");
  doc.setCreationDate(FIXED_DATE);
  doc.setModificationDate(FIXED_DATE);

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const first = src.getPage(s.source.pages[0]!.page - 1).getSize();
  const cover = doc.addPage([first.width, first.height]);
  drawCover(cover, s, regular, bold, s.source.pages.length);

  const copied = await doc.copyPages(src, s.source.pages.map((p) => p.page - 1));
  copied.forEach((page, i) => {
    const slice = s.source.pages[i]!;
    doc.addPage(page);
    if (!slice.keep) return;
    const box = page.getMediaBox();
    const yMin = Math.max(box.y, slice.keep.yMin);
    const yMax = Math.min(box.y + box.height, slice.keep.yMax);
    // white-out everything outside the kept band, then shrink the page to that band
    if (yMin > box.y) page.drawRectangle({ x: box.x, y: box.y, width: box.width, height: yMin - box.y, color: rgb(1, 1, 1) });
    if (yMax < box.y + box.height)
      page.drawRectangle({ x: box.x, y: yMax, width: box.width, height: box.y + box.height - yMax, color: rgb(1, 1, 1) });
    page.setMediaBox(box.x, yMin, box.width, yMax - yMin);
    page.setCropBox(box.x, yMin, box.width, yMax - yMin);
  });

  const bytes = await doc.save();
  writeFileSync(path.join(OUT_DIR, s.pdfFilename), bytes);
  return { pages: doc.getPageCount(), bytes: bytes.length };
}

function writeMarkdown() {
  writeFileSync(path.join(ROOT, MULTI_EXAM_SYLLABUS_MD), buildMultiExamSyllabusMd());

  // Enrich the legacy batch file in place: the hand-written maths units stay first (so the
  // teacher plan's syllabus lines for the five maths traps are unchanged), followed by a
  // generated reference of every exam/subject's chapters and misconception rules.
  const current = readFileSync(MATH_MD, "utf8");
  const head = (current.includes(GEN_BEGIN) ? current.slice(0, current.indexOf(GEN_BEGIN)) : current).trimEnd();
  // nest each summary under this section: shift its headings down two levels
  const body = SYLLABI.map((s) => s.syllabusSummaryMd.replace(/^(#{1,4}) /gm, (_m, h: string) => `${h}## `)).join("\n");
  writeFileSync(
    MATH_MD,
    [
      head,
      "",
      GEN_BEGIN,
      "",
      "## অঙ্ক AI Batch Reference — All Exams & Subjects (সব পরীক্ষা ও বিষয়)",
      "",
      "Official per-subject syllabus PDFs live in `data/syllabi/`; the full bilingual reference is",
      `\`${MULTI_EXAM_SYLLABUS_MD}\`. Summary per exam and subject:`,
      "",
      body,
      GEN_END,
      "",
    ].join("\n")
  );
}

if (import.meta.main) {
  mkdirSync(OUT_DIR, { recursive: true });
  const cache = new Map<string, PDFDocument>();
  let n = 0;
  for (const s of SYLLABI) {
    const r = await buildOne(s, cache);
    n++;
    const crops = s.source.pages.filter((p) => p.keep).map((p) => p.page);
    console.log(
      `[syllabi] ${s.pdfFilename.padEnd(34)} ${String(r.pages).padStart(3)} pages ${(r.bytes / 1024).toFixed(0).padStart(6)} KB` +
        `  ${s.classScope}${crops.length ? `  (cropped source p.${crops.join(", ")})` : ""}`
    );
  }
  writeMarkdown();
  console.log(`[syllabi] wrote ${n} PDFs to data/syllabi/, ${MULTI_EXAM_SYLLABUS_MD} and data/madhyamik_math_syllabus.md`);
}
