/**
 * Student → teacher doubts: text and/or one photo, answered by a teacher of the same exam and subject.
 *
 * Isolation: a doubt is visible to exactly its own student and to teachers whose cookie is locked to the
 * same (exam, subject). canSee() is the one place that decides it, and exam, student and teacher always
 * come from the signed cookie, never from the request. Photos are stored under random names outside
 * public/ and are only ever sent by the authorized image route.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import { displayNameOf, requireAuth, requireStudent, requireTeacher, studentExamOf, type SessionClaims } from "./auth.js";
import { EXAM_META, SUBJECT_META, examHasSubject, isSubjectId, type ExamId, type SubjectId } from "./data.js";
import { is_geniffy_configured, redactSecrets, remember } from "./memory.js";
import { atomicWriteFile } from "./store.js";

export interface Doubt {
  id: string;
  studentId: string;
  studentName: string;
  exam: ExamId;
  subject: SubjectId;
  questionText: string;
  /** file name inside the uploads folder; never sent to a browser */
  questionImage?: string;
  status: "open" | "answered";
  createdAt: string;
  answeredAt?: string;
  teacherId?: string;
  teacherName?: string;
  solutionText?: string;
  solutionImage?: string;
}

export class DoubtError extends Error {
  override name = "DoubtError";
  constructor(
    readonly status: 400 | 403 | 404 | 409 | 503,
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOUBT_CHARS = 2000;
const MAX_SOLUTION_CHARS = 4000;
const IMAGE_NAME_RE = /^[0-9a-f-]{36}\.(png|jpg|webp)$/;
const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
type ImageExt = keyof typeof MIME;

/** The type the bytes really are, whatever the upload calls itself. */
function sniffImage(b: Buffer): ImageExt | null {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

interface Upload {
  buffer: Buffer;
  ext: ImageExt;
}

export interface DoubtStoreOptions {
  /** default: ANKO_DOUBTS_FILE, else data/doubts.json */
  file?: string;
  /** default: ANKO_DOUBT_UPLOADS_DIR, else data/doubt-uploads */
  uploadsDir?: string;
}

export class DoubtStore {
  readonly file: string;
  readonly uploadsDir: string;
  private doubts: Map<string, Doubt> | null = null;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(opts: DoubtStoreOptions = {}) {
    this.file = resolve(opts.file ?? (process.env.ANKO_DOUBTS_FILE?.trim() || "data/doubts.json"));
    this.uploadsDir = resolve(opts.uploadsDir ?? (process.env.ANKO_DOUBT_UPLOADS_DIR?.trim() || "data/doubt-uploads"));
  }

  /** Read on first use. A file that can't be read is left as it is: writing now would erase what is in it. */
  private all(): Map<string, Doubt> {
    if (this.doubts) return this.doubts;
    let raw: string | null = null;
    try {
      raw = readFileSync(this.file, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw this.unreadable();
    }
    if (raw === null) return (this.doubts = new Map());
    try {
      const parsed = JSON.parse(raw) as { version?: number; doubts?: Doubt[] };
      if (parsed.version !== 1 || !Array.isArray(parsed.doubts)) throw new Error("bad shape");
      return (this.doubts = new Map(parsed.doubts.map((d) => [d.id, d])));
    } catch {
      throw this.unreadable();
    }
  }

  private unreadable(): DoubtError {
    console.error(`[doubts] ${this.file} could not be read; doubts are off until it is fixed`);
    return new DoubtError(503, "doubts_unavailable", "Doubts are unavailable right now. Try again later.");
  }

  private persist(): Promise<void> {
    const run = this.writeChain.then(() => atomicWriteFile(this.file, JSON.stringify({ version: 1, doubts: [...this.all().values()] }, null, 2)));
    this.writeChain = run.catch(() => {});
    return run;
  }

  private async saveImage(image: Upload | undefined): Promise<string | undefined> {
    if (!image) return undefined;
    const name = `${randomUUID()}.${image.ext}`;
    await mkdir(this.uploadsDir, { recursive: true });
    await writeFile(join(this.uploadsDir, name), image.buffer, { flag: "wx" });
    return name;
  }

  private async dropImage(name: string | undefined): Promise<void> {
    if (!name || !IMAGE_NAME_RE.test(name)) return;
    await unlink(join(this.uploadsDir, name)).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== "ENOENT") console.error(`[doubts] a photo could not be deleted: ${err.code}`);
    });
  }

  get(id: string): Doubt {
    const d = this.all().get(id);
    if (!d) throw new DoubtError(404, "doubt_not_found", "This doubt no longer exists.");
    return d;
  }

  list(match: (d: Doubt) => boolean): Doubt[] {
    return [...this.all().values()].filter(match);
  }

  async ask(input: Pick<Doubt, "studentId" | "studentName" | "exam" | "subject" | "questionText">, image?: Upload): Promise<Doubt> {
    const doubts = this.all();
    const questionImage = await this.saveImage(image);
    const doubt: Doubt = {
      id: randomUUID(),
      ...input,
      ...(questionImage ? { questionImage } : {}),
      status: "open",
      createdAt: new Date().toISOString(),
    };
    doubts.set(doubt.id, doubt);
    try {
      await this.persist();
    } catch (err) {
      doubts.delete(doubt.id);
      await this.dropImage(questionImage);
      throw err;
    }
    return doubt;
  }

  async answer(id: string, input: Pick<Doubt, "teacherId" | "teacherName" | "solutionText">, image?: Upload): Promise<Doubt> {
    const assertOpen = () => {
      const d = this.get(id);
      if (d.status === "answered") throw new DoubtError(409, "already_answered", "This doubt has already been answered.");
      return d;
    };
    assertOpen();
    const solutionImage = await this.saveImage(image);
    let before: Doubt | undefined;
    try {
      before = assertOpen(); // again: another teacher may have answered while the photo was being saved
      const answered: Doubt = {
        ...before,
        ...input,
        ...(solutionImage ? { solutionImage } : {}),
        status: "answered",
        answeredAt: new Date().toISOString(),
      };
      this.all().set(id, answered);
      await this.persist();
      return answered;
    } catch (err) {
      if (before && this.all().has(id)) this.all().set(id, before);
      await this.dropImage(solutionImage);
      throw err;
    }
  }

  async readImage(name: string | undefined): Promise<{ body: Buffer; type: string }> {
    const ext = IMAGE_NAME_RE.exec(name ?? "")?.[1] as ImageExt | undefined;
    const body = ext ? await readFile(join(this.uploadsDir, name!)).catch(() => null) : null;
    if (!ext || !body) throw new DoubtError(404, "image_not_found", "This photo is not available.");
    return { body, type: MIME[ext] };
  }

  /** Every doubt of one student, with the photos of the questions and of their solutions. */
  async deleteStudent(studentId: string): Promise<void> {
    const own = this.list((d) => d.studentId === studentId);
    if (!own.length) return;
    for (const d of own) this.all().delete(d.id);
    await this.persist();
    await Promise.all(own.flatMap((d) => [this.dropImage(d.questionImage), this.dropImage(d.solutionImage)]));
  }
}

/** The one rule for reading a doubt or its photos. */
function canSee(auth: SessionClaims, d: Doubt): boolean {
  return auth.role === "student" ? d.studentId === auth.uid : inTeacherScope(auth, d);
}

const inTeacherScope = (auth: SessionClaims, d: Doubt): boolean =>
  auth.role === "teacher" && auth.exam !== undefined && auth.subject !== undefined && d.exam === auth.exam && d.subject === auth.subject;

/** What a browser gets: no internal ids and no file names, only whether there is a photo to ask for. */
const view = ({ studentId: _s, teacherId: _t, questionImage, solutionImage, ...d }: Doubt) => ({
  ...d,
  questionImage: Boolean(questionImage),
  solutionImage: Boolean(solutionImage),
});

const FORBIDDEN = () => new DoubtError(403, "forbidden_doubt", "This doubt belongs to another student or another class.");

const memoryUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 20, fieldSize: 32 * 1024 } }).single("image");

/** Reads an optional `image` part; anything wrong with the upload is the sender's 400. */
function acceptImage(req: Request, res: Response, next: NextFunction): void {
  memoryUpload(req, res, (err: unknown) => {
    if (!err) return next();
    const tooBig = (err as { code?: string }).code === "LIMIT_FILE_SIZE";
    next(
      tooBig
        ? new DoubtError(400, "image_too_large", "The photo must be 5 MB or smaller.")
        : new DoubtError(400, "invalid_upload", "This upload could not be read.")
    );
  });
}

function imageOf(req: Request): Upload | undefined {
  if (!req.file) return undefined;
  const ext = sniffImage(req.file.buffer);
  if (!ext || req.file.mimetype !== MIME[ext]) throw new DoubtError(400, "invalid_image", "Choose a PNG, JPG or WEBP photo.");
  return { buffer: req.file.buffer, ext };
}

function textOf(value: unknown, max: number, image: Upload | undefined): string {
  const text = typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "";
  if (text.length > max) throw new DoubtError(400, "text_too_long", `Use at most ${max} characters.`);
  if (!text && !image) throw new DoubtError(400, "empty_doubt", "Type something or add a photo.");
  return text;
}

/** Saves a one-line summary in the student's own Geniffy space. */
export type RememberDoubt = (d: Doubt) => Promise<unknown>;
const rememberInGeniffy: RememberDoubt = async (d) => {
  if (!is_geniffy_configured()) return;
  const scope = `${EXAM_META[d.exam].shortEn} · ${SUBJECT_META[d.subject].nameEn}`;
  await remember(d.studentId, `I asked my teacher a doubt in ${scope}: "${d.questionText}"`, {
    title: `Doubt in ${scope}`,
    saidAt: d.createdAt,
    externalId: `doubt:${d.id}`,
    labels: { kind: "doubt", exam: d.exam, subject: d.subject },
  });
};

export class DoubtDesk {
  readonly store: DoubtStore;
  /** memory writes still on their way, so erasing a student's space can wait for them */
  private saving = new Map<string, Set<Promise<unknown>>>();

  constructor(
    opts: DoubtStoreOptions = {},
    private readonly rememberDoubt: RememberDoubt = rememberInGeniffy
  ) {
    this.store = new DoubtStore(opts);
  }

  /** Never awaited by the request: a slow or offline Geniffy can't delay or fail a doubt. */
  private saveToMemory(d: Doubt): void {
    if (!d.questionText) return;
    const mine = this.saving.get(d.studentId) ?? new Set();
    this.saving.set(d.studentId, mine);
    const job: Promise<unknown> = Promise.resolve()
      .then(() => this.rememberDoubt(d))
      .catch((err: unknown) => console.warn(`[doubts] memory summary not saved: ${redactSecrets(err instanceof Error ? err.message : String(err))}`))
      .finally(() => {
        mine.delete(job);
        if (!mine.size && this.saving.get(d.studentId) === mine) this.saving.delete(d.studentId);
      });
    mine.add(job);
  }

  async settled(studentId: string): Promise<void> {
    await Promise.all(this.saving.get(studentId) ?? []);
  }

  router(): Router {
    const r = Router();
    r.use((_req, res, next) => {
      res.setHeader("Cache-Control", "private, no-store");
      next();
    });

    r.post("/", requireStudent, acceptImage, async (req, res) => {
      const auth = req.auth!;
      const body = (req.body ?? {}) as { subject?: unknown; questionText?: unknown };
      const exam = auth.exam ?? studentExamOf(auth.uid)!;
      const subject = validSubject(exam, body.subject);
      const image = imageOf(req);
      const questionText = textOf(body.questionText, MAX_DOUBT_CHARS, image);
      const doubt = await this.store.ask({ studentId: auth.uid, studentName: displayNameOf(auth.uid), exam, subject, questionText }, image);
      this.saveToMemory(doubt);
      res.status(201).json({ doubt: view(doubt) });
    });

    r.get("/mine", requireStudent, (req, res) => {
      const auth = req.auth!;
      const wanted = req.query.subject;
      const subject = wanted === undefined || wanted === "" ? null : validSubject(auth.exam ?? studentExamOf(auth.uid)!, wanted);
      const doubts = this.store
        .list((d) => d.studentId === auth.uid && (!subject || d.subject === subject))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      res.json({ doubts: doubts.map(view), answeredCount: doubts.filter((d) => d.status === "answered").length });
    });

    // exam and subject strictly from the cookie; anything in the query is ignored
    r.get("/teacher", requireTeacher, (req, res) => {
      const all = this.store.list((d) => inTeacherScope(req.auth!, d));
      const open = all.filter((d) => d.status === "open").sort((a, b) => a.createdAt.localeCompare(b.createdAt)); // longest wait first
      const answered = all.filter((d) => d.status === "answered").sort((a, b) => (b.answeredAt ?? "").localeCompare(a.answeredAt ?? ""));
      res.json({ doubts: [...open, ...answered].map(view), openCount: open.length });
    });

    r.post("/:id/answer", requireTeacher, acceptImage, async (req, res) => {
      const auth = req.auth!;
      const doubt = this.store.get(String(req.params.id));
      if (!inTeacherScope(auth, doubt)) throw FORBIDDEN();
      const image = imageOf(req);
      const solutionText = textOf((req.body as { solutionText?: unknown } | undefined)?.solutionText, MAX_SOLUTION_CHARS, image);
      const answered = await this.store.answer(doubt.id, { teacherId: auth.uid, teacherName: displayNameOf(auth.uid), solutionText }, image);
      res.json({ doubt: view(answered) });
    });

    r.get("/:id/image/:kind", requireAuth, async (req, res) => {
      const { id, kind } = req.params;
      if (kind !== "question" && kind !== "solution") throw new DoubtError(404, "image_not_found", "This photo is not available.");
      const doubt = this.store.get(String(id));
      if (!canSee(req.auth!, doubt)) throw FORBIDDEN();
      const { body, type } = await this.store.readImage(kind === "question" ? doubt.questionImage : doubt.solutionImage);
      res.setHeader("Content-Type", type);
      res.setHeader("Content-Length", String(body.length));
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", "inline");
      res.end(body);
    });

    r.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (!(err instanceof DoubtError)) return next(err);
      res.status(err.status).json({ error: err.code, message: err.message });
    });
    return r;
  }
}

function validSubject(exam: ExamId, subject: unknown): SubjectId {
  if (!isSubjectId(subject) || !examHasSubject(exam, subject)) {
    throw new DoubtError(400, "invalid_subject", `Choose a subject of ${EXAM_META[exam].shortEn}.`);
  }
  return subject;
}
