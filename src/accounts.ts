/**
 * Registered student and teacher accounts: name, email and an Argon2id password hash (Bun.password) in
 * data/users.json, written atomically and never committed. The demo students and teachers are not in here: they
 * stay on their allowlists in curriculum/cohort.ts. Passwords and hashes never leave this file and are never logged.
 */
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  EXAM_LABEL,
  EXAM_META,
  STUDENT_PROFILES,
  examHasSubject,
  isExamId,
  isSubjectId,
  type ExamId,
  type Language,
  type SubjectId,
} from "./data.js";
import type { StudentProfile } from "./curriculum/types.js";
import { atomicWriteFile } from "./store.js";

declare const Bun: {
  password: { hash(password: string): Promise<string>; verify(password: string, hash: string): Promise<boolean> };
};

interface AccountRecord {
  uid: string;
  name: string;
  /** trimmed and lower-cased; also the record's key in the file */
  email: string;
  passwordHash: string;
  role: "student" | "teacher";
  exam: ExamId;
  /** teachers only: the one subject of `exam` they are locked to */
  subject?: SubjectId;
  language: Language;
  createdAt: string;
}

/** What the rest of the server may see of an account. */
export type Account = Omit<AccountRecord, "passwordHash" | "email">;

export class AccountError extends Error {
  override name = "AccountError";
  constructor(
    readonly status: 400 | 401 | 409 | 503,
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

const UID_RE = /^u_[0-9a-f]{10}$/;
/** A registered student's id (teachers get t_…). It can't be a demo id: none of those has this shape. */
export const isRegisteredId = (uid: string): boolean => UID_RE.test(uid);

const EMAIL_RE = /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[^\s@.<>()",;:\\[\]]{2,}$/;
// letters of any script, digits and the usual name punctuation: the name is shown, and used in tutor prompts
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\p{N}\u200c\u200d .'’-]*$/u;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

const normalizeEmail = (v: unknown): string => (typeof v === "string" ? v.trim().toLowerCase() : "");

function validate(input: Record<string, unknown>) {
  const role = input.role ?? "student";
  if (role !== "student" && role !== "teacher") throw new AccountError(400, "invalid_role", "Choose Student or Teacher.");
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  if ([...name].length < 2 || [...name].length > 60 || !NAME_RE.test(name)) {
    throw new AccountError(400, "invalid_name", "Enter your name: 2 to 60 letters.");
  }
  const email = normalizeEmail(input.email);
  if (email.length > 120 || !EMAIL_RE.test(email)) throw new AccountError(400, "invalid_email", "Enter a valid email address.");
  const password = input.password;
  if (typeof password !== "string" || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    throw new AccountError(400, "invalid_password", `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters for the password.`);
  }
  if (!isExamId(input.exam)) throw new AccountError(400, "invalid_exam", "Choose your exam.");
  const exam = input.exam;
  let subject: SubjectId | undefined; // a student never has one, so whatever a student sends here is ignored
  if (role === "teacher") {
    // the same exam/subject table that assertValidScope and the signed cookie are checked against
    if (!isSubjectId(input.subject) || !examHasSubject(exam, input.subject)) {
      throw new AccountError(400, "invalid_subject", `Choose one subject taught in ${EXAM_META[exam].shortEn}.`);
    }
    subject = input.subject;
  }
  if (input.language !== "en" && input.language !== "bn") throw new AccountError(400, "invalid_language", "Choose English or বাংলা.");
  return { name, email, password, role: role as AccountRecord["role"], exam, ...(subject ? { subject } : {}), language: input.language as Language };
}

const publicAccount = ({ passwordHash: _hash, email: _email, ...account }: AccountRecord): Account => account;

export class AccountStore {
  private byEmail = new Map<string, AccountRecord>();
  private byUid = new Map<string, AccountRecord>();
  /** emails being registered right now, so two requests can't both pass the duplicate check */
  private pending = new Set<string>();
  private writeChain: Promise<void> = Promise.resolve();
  private readable = true;
  private dummyHash: Promise<string> | null = null;

  constructor(readonly file: string) {
    let raw: string;
    try {
      raw = readFileSync(file, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") this.unreadable();
      return;
    }
    try {
      const parsed = JSON.parse(raw) as { version?: number; users?: Record<string, AccountRecord> };
      if (parsed.version !== 1 || !parsed.users || typeof parsed.users !== "object") throw new Error("bad shape");
      for (const r of Object.values(parsed.users)) this.index(r);
    } catch {
      this.unreadable();
    }
  }

  /** The file is left exactly as it is: writing now would erase accounts we could not read. */
  private unreadable(): void {
    this.readable = false;
    console.error(`[accounts] ${this.file} could not be read; account sign-in and registration are off until it is fixed`);
  }

  private index(r: AccountRecord): void {
    this.byEmail.set(r.email, r);
    this.byUid.set(r.uid, r);
  }

  private persist(): Promise<void> {
    const run = this.writeChain.then(() =>
      atomicWriteFile(this.file, JSON.stringify({ version: 1, users: Object.fromEntries(this.byEmail) }, null, 2))
    );
    this.writeChain = run.catch(() => {});
    return run;
  }

  private assertReadable(): void {
    if (!this.readable) throw new AccountError(503, "accounts_unavailable", "Accounts are unavailable right now. The demo profiles still work.");
  }

  get(uid: string): Account | null {
    const r = this.byUid.get(uid);
    return r ? publicAccount(r) : null;
  }

  /** For the account's own owner only (GET /api/auth/me). */
  emailOf(uid: string): string | null {
    return this.byUid.get(uid)?.email ?? null;
  }

  /** Deletes the account; every cookie signed for it stops working at once. False when there is none. */
  async remove(uid: string): Promise<boolean> {
    this.assertReadable();
    const record = this.byUid.get(uid);
    if (!record) return false;
    this.byUid.delete(uid);
    this.byEmail.delete(record.email);
    try {
      await this.persist();
    } catch (err) {
      this.index(record);
      throw err;
    }
    return true;
  }

  async register(input: Record<string, unknown>): Promise<Account> {
    const { password, ...fields } = validate(input);
    this.assertReadable();
    if (this.byEmail.has(fields.email) || this.pending.has(fields.email)) {
      throw new AccountError(409, "email_taken", "An account with this email already exists. Sign in instead.");
    }
    this.pending.add(fields.email);
    try {
      const passwordHash = await Bun.password.hash(password);
      let uid: string;
      do uid = `${fields.role === "teacher" ? "t" : "u"}_${randomBytes(5).toString("hex")}`;
      while (this.byUid.has(uid));
      const record: AccountRecord = { uid, ...fields, passwordHash, createdAt: new Date().toISOString() };
      this.index(record);
      try {
        await this.persist();
      } catch (err) {
        this.byEmail.delete(record.email);
        this.byUid.delete(uid);
        throw err;
      }
      return publicAccount(record);
    } finally {
      this.pending.delete(fields.email);
    }
  }

  /**
   * One answer for a wrong password and an unknown email. An unknown email still pays for a real hash check,
   * so the response time doesn't tell them apart either.
   */
  async authenticate(emailInput: unknown, passwordInput: unknown): Promise<Account> {
    this.assertReadable();
    const record = this.byEmail.get(normalizeEmail(emailInput));
    this.dummyHash ??= Bun.password.hash(randomBytes(16).toString("hex"));
    const hash = record?.passwordHash ?? (await this.dummyHash);
    const usable = typeof passwordInput === "string" && passwordInput.length > 0 && passwordInput.length <= PASSWORD_MAX;
    const ok = await Bun.password.verify(usable ? passwordInput : "-", hash).catch(() => false);
    if (!record || !usable || !ok) throw new AccountError(401, "invalid_credentials", "Invalid email or password");
    return publicAccount(record);
  }
}

let shared: AccountStore | null = null;

/** The server's accounts: ANKO_USERS_FILE (tests use a temp file), else data/users.json. Read on first use. */
export function getAccounts(): AccountStore {
  return (shared ??= new AccountStore(resolve(process.env.ANKO_USERS_FILE?.trim() || "data/users.json")));
}

/** The (exam, subject) a registered teacher is locked to; undefined for everyone else. */
export function registeredTeacherScope(uid: string): { exam: ExamId; subject: SubjectId } | undefined {
  const account = getAccounts().get(uid);
  return account?.role === "teacher" && account.subject ? { exam: account.exam, subject: account.subject } : undefined;
}

/** Profile of any student who can be signed in: one of the demo cohort, or a registered account. */
export function studentProfileOf(uid: string): StudentProfile | undefined {
  if (Object.hasOwn(STUDENT_PROFILES, uid)) return STUDENT_PROFILES[uid];
  const account = isRegisteredId(uid) ? getAccounts().get(uid) : null;
  return account ? { id: uid, name: account.name, exam: EXAM_LABEL[account.exam], examId: account.exam, language: account.language } : undefined;
}
