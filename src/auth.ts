/**
 * Stateless, HMAC-SHA256 signed HttpOnly session cookies.
 *
 * Token format: v1.<base64url(JSON claims)>.<base64url(HMAC-SHA256)>
 * Identity (uid + role) and scope (exam, and for teachers one subject) are derived strictly
 * from the verified cookie, never from req.body / req.query, and survive full server restarts.
 *
 * Scope rules (V2):
 *  - a student cookie carries their own exam (from their demo profile or account) and never a subject;
 *  - a teacher cookie is locked to exactly one (exam, subject) pair of EXAM_SUBJECTS; for a registered
 *    teacher that is always the pair stored with their account.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import { AccountError, getAccounts, registeredTeacherScope, studentProfileOf } from "./accounts.js";
import { studentSpaceId } from "./memory.js";
import {
  EXAM_META,
  STUDENT_PROFILES,
  SUBJECT_META,
  TEACHER_PROFILES,
  examHasSubject,
  isExamId,
  isSubjectId,
  type ExamId,
  type SubjectId,
} from "./data.js";

export type Role = "student" | "teacher";

export interface SessionClaims {
  v: 1;
  uid: string;
  role: Role;
  /** Student: their exam. Teacher: the locked exam. */
  exam?: ExamId;
  /** Teacher only: the one locked subject of `exam`. */
  subject?: SubjectId;
  iat: number;
  exp: number;
}

/** A teacher who signs in without choosing a scope (legacy clients) is locked to this pair. */
export const DEFAULT_TEACHER_SCOPE: Readonly<{ exam: ExamId; subject: SubjectId }> = Object.freeze({
  exam: "madhyamik",
  subject: "mathematics",
});

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by requireAuth from the verified cookie. Never trust anything else for identity. */
      auth?: SessionClaims;
    }
  }
}

/** Every synthetic cohort student (test data only) can sign in; derived from data.ts so they never drift. */
export const STUDENT_IDS: readonly string[] = Object.freeze(Object.keys(STUDENT_PROFILES));
export const TEACHER_IDS: readonly string[] = Object.freeze(Object.keys(TEACHER_PROFILES));

export const DISPLAY_NAMES: Readonly<Record<string, string>> = Object.freeze({
  ...Object.fromEntries(Object.values(STUDENT_PROFILES).map((p) => [p.id, p.name])),
  ...Object.fromEntries(Object.values(TEACHER_PROFILES).map((t) => [t.id, t.name])),
});

/**
 * Role of an allowlisted demo user. This is what the password-free POST /login trusts, so registered
 * accounts must never be added here: anyone who saw their id could then sign in without a password.
 */
export function roleFor(userId: string): Role | null {
  if ((STUDENT_IDS as readonly string[]).includes(userId)) return "student";
  if ((TEACHER_IDS as readonly string[]).includes(userId)) return "teacher";
  return null;
}

/** Role a signed cookie may carry: a demo user's, or that of a registered account that still exists. */
function sessionRoleFor(userId: string): Role | null {
  return roleFor(userId) ?? (studentProfileOf(userId) ? "student" : registeredTeacherScope(userId) ? "teacher" : null);
}

/** Name of anyone who can be signed in: a demo user or a registered account. */
export const displayNameOf = (uid: string): string => DISPLAY_NAMES[uid] ?? getAccounts().get(uid)?.name ?? uid;

export const COOKIE_NAME = "shikkhok_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12h
const CLOCK_SKEW_SECONDS = 60;
const DEV_FALLBACK_SECRET = "shikkhok-dev-only-insecure-secret-do-not-use-in-prod";
let warnedAboutSecret = false;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) {
    if (secret.length < 32 && !warnedAboutSecret) {
      warnedAboutSecret = true;
      console.warn("[auth] SESSION_SECRET is shorter than 32 chars; use a longer random secret.");
    }
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("[auth] SESSION_SECRET must be set in production");
  }
  if (!warnedAboutSecret) {
    warnedAboutSecret = true;
    console.warn(
      "[auth] SESSION_SECRET is not set - using fixed DEV fallback secret. Set SESSION_SECRET in .env."
    );
  }
  return DEV_FALLBACK_SECRET;
}

function hmac(data: string, secret = getSecret()): Buffer {
  return createHmac("sha256", secret).update(data, "utf8").digest();
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

/** The exam a student is enrolled in (their cookie's exam, else their profile). */
export function studentExamOf(uid: string): ExamId | undefined {
  return studentProfileOf(uid)?.examId;
}

/**
 * Signs a session. Students are bound to their own exam (default: their profile's exam);
 * teachers to one (exam, subject) pair (default when both are omitted: a registered teacher's own pair,
 * else DEFAULT_TEACHER_SCOPE).
 * Throws on anything that would not verify.
 */
export function signSession(
  userId: string,
  opts: { exam?: ExamId; subject?: SubjectId; now?: number; ttlSeconds?: number } = {}
): string {
  const normalized = userId.trim().toLowerCase();
  const role = sessionRoleFor(normalized);
  if (!role) throw new Error("[auth] refusing to sign session for non-allowlisted user");
  let exam = opts.exam;
  let subject = opts.subject;
  if (role === "student") {
    if (subject !== undefined) throw new Error("[auth] a student session never carries a subject");
    exam ??= studentExamOf(normalized);
  } else if (exam === undefined && subject === undefined) {
    ({ exam, subject } = registeredTeacherScope(normalized) ?? DEFAULT_TEACHER_SCOPE);
  }
  const iat = opts.now ?? nowSeconds();
  const claims: SessionClaims = {
    v: 1,
    uid: normalized,
    role,
    ...(exam !== undefined ? { exam } : {}),
    ...(subject !== undefined ? { subject } : {}),
    iat,
    exp: iat + (opts.ttlSeconds ?? SESSION_TTL_SECONDS),
  };
  if (!isClaims(claims) || !scopeAllowed(claims)) throw new Error("[auth] refusing to sign an invalid exam/subject scope");
  const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const signed = `v1.${payload}`;
  return `${signed}.${hmac(signed).toString("base64url")}`;
}

export function verifySession(
  token: string | undefined | null,
  opts: { now?: number } = {}
): SessionClaims | null {
  if (!token || typeof token !== "string" || token.length > 1024) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const [version, payload, sig] = parts as [string, string, string];

  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  const expected = hmac(`${version}.${payload}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  let claims: unknown;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!isClaims(claims)) return null;

  const now = opts.now ?? nowSeconds();
  if (claims.exp <= now) return null;
  if (claims.iat > now + CLOCK_SKEW_SECONDS) return null;
  if (sessionRoleFor(claims.uid) !== claims.role) return null;
  if (!scopeAllowed(claims)) return null;
  return claims;
}

/** Scope invariants that depend on who the user is (run after the signature checks). */
function scopeAllowed(c: SessionClaims): boolean {
  if (c.role === "student") {
    // never a subject; an exam, when present, must be the student's own
    return c.subject === undefined && (c.exam === undefined || c.exam === studentExamOf(c.uid));
  }
  // teachers are always locked to exactly one valid (exam, subject) pair; a registered teacher only to their own
  const own = registeredTeacherScope(c.uid);
  if (own && (c.exam !== own.exam || c.subject !== own.subject)) return false;
  return c.exam !== undefined && c.subject !== undefined && examHasSubject(c.exam, c.subject);
}

function isClaims(x: unknown): x is SessionClaims {
  if (!x || typeof x !== "object") return false;
  const c = x as Record<string, unknown>;
  return (
    c.v === 1 &&
    typeof c.uid === "string" &&
    (c.role === "student" || c.role === "teacher") &&
    Number.isInteger(c.iat) &&
    Number.isInteger(c.exp) &&
    (c.exam === undefined || isExamId(c.exam)) &&
    (c.subject === undefined || (isSubjectId(c.subject) && isExamId(c.exam) && examHasSubject(c.exam, c.subject))) &&
    !(c.role === "student" && c.subject !== undefined)
  );
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (!name || name in out) continue;
    const raw = part.slice(eq + 1).trim().replace(/^"(.*)"$/, "$1");
    try {
      out[name] = decodeURIComponent(raw);
    } catch {
      out[name] = raw;
    }
  }
  return out;
}

function cookieAttrs(maxAgeSeconds: number): string {
  const secure = process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "1";
  return ["Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAgeSeconds}`, secure ? "Secure" : ""]
    .filter(Boolean)
    .join("; ");
}

export function sessionCookie(token: string): string {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; ${cookieAttrs(SESSION_TTL_SECONDS)}`;
}

export function clearedSessionCookie(): string {
  return `${COOKIE_NAME}=; ${cookieAttrs(0)}`;
}

export function claimsFromRequest(req: Request): SessionClaims | null {
  return verifySession(parseCookies(req.headers.cookie)[COOKIE_NAME]);
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const hadCookie = COOKIE_NAME in parseCookies(req.headers.cookie);
  const claims = claimsFromRequest(req);
  if (!claims) {
    if (hadCookie) res.setHeader("Set-Cookie", clearedSessionCookie());
    res.status(401).json({ error: "unauthenticated" });
    return;
  }
  req.auth = claims;
  next();
}

function requireRole(role: Role) {
  return (req: Request, res: Response, next: NextFunction): void => {
    requireAuth(req, res, () => {
      if (req.auth?.role !== role) {
        res.status(403).json({ error: `${role}_only` });
        return;
      }
      next();
    });
  };
}

export const requireStudent = requireRole("student");
export const requireTeacher = requireRole("teacher");

type LoginScope = { exam?: ExamId; subject?: SubjectId } | { status: 400 | 403; error: string; message: string };

function studentLoginScope(userId: string, exam: unknown, given: (v: unknown) => boolean): LoginScope {
  const own = studentExamOf(userId)!;
  if (!given(exam)) return { exam: own }; // legacy clients: the student's own exam
  if (!isExamId(exam)) return { status: 400, error: "invalid_exam", message: "Unknown exam." };
  if (exam !== own) {
    return {
      status: 403,
      error: "forbidden_exam_scope",
      message: `${DISPLAY_NAMES[userId] ?? userId} is enrolled in ${EXAM_META[own].shortEn}, not ${EXAM_META[exam].shortEn}.`,
    };
  }
  return { exam }; // a student cookie never carries a subject
}

function teacherLoginScope(exam: unknown, subject: unknown, given: (v: unknown) => boolean): LoginScope {
  if (!given(exam) && !given(subject)) return { ...DEFAULT_TEACHER_SCOPE }; // legacy clients
  if (!given(exam)) return { status: 400, error: "exam_required", message: "Choose an exam first." };
  if (!given(subject)) return { status: 400, error: "subject_required", message: "Choose exactly one subject." };
  if (!isExamId(exam)) return { status: 400, error: "invalid_exam", message: "Unknown exam." };
  if (!isSubjectId(subject) || !examHasSubject(exam, subject)) {
    return {
      status: 400,
      error: "invalid_exam_subject",
      message: `${EXAM_META[exam].shortEn} has no subject "${String(subject)}".`,
    };
  }
  return { exam, subject };
}

function meBody({ uid, role, exam, subject, exp }: SessionClaims) {
  const effectiveExam = exam ?? (role === "student" ? studentExamOf(uid) : undefined);
  const account = getAccounts().get(uid);
  return {
    authenticated: true,
    userId: uid,
    role,
    displayName: displayNameOf(uid),
    ...(account ? { language: account.language } : {}),
    exam: effectiveExam ?? null,
    subject: subject ?? null,
    examLabel: effectiveExam ? EXAM_META[effectiveExam].shortEn : null,
    subjectLabel: subject ? SUBJECT_META[subject].nameEn : null,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

/** GET /me: the session plus what the signed-in person's own profile card shows. Never a password hash. */
function profileBody(claims: SessionClaims) {
  const { uid, role } = claims;
  const account = getAccounts().get(uid);
  return {
    ...meBody(claims),
    email: getAccounts().emailOf(uid),
    isRegistered: account !== null,
    language: account?.language ?? studentProfileOf(uid)?.language ?? null,
    spaceId: role === "student" ? studentSpaceId(uid) : null,
  };
}

export interface AuthRouterOptions {
  /** prepares the new student's empty learning record */
  onRegister?: (uid: string) => Promise<void>;
  /** runs before a student's account goes: if it fails, the account stays and they can try again */
  onDeleteStudent?: (uid: string) => Promise<void>;
  /** erases their learning record and memory space; false when the Geniffy space could not be erased */
  onStudentDeleted?: (uid: string) => Promise<boolean>;
}

export function authRouter(opts: AuthRouterOptions = {}): Router {
  const r = Router();
  r.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  r.post("/login", (req, res) => {
    const body = (req.body ?? {}) as { userId?: unknown; exam?: unknown; subject?: unknown };
    const userId = typeof body.userId === "string" ? body.userId.trim().toLowerCase() : "";
    const role = /^[a-z0-9_]{1,32}$/.test(userId) ? roleFor(userId) : null;
    if (!role) {
      res.status(401).json({ error: "unknown_user" });
      return;
    }
    const given = (v: unknown) => v !== undefined && v !== null && v !== "";
    const scope = role === "student" ? studentLoginScope(userId, body.exam, given) : teacherLoginScope(body.exam, body.subject, given);
    if ("error" in scope) {
      res.status(scope.status).json({ error: scope.error, message: scope.message });
      return;
    }
    const token = signSession(userId, scope);
    res.setHeader("Set-Cookie", sessionCookie(token));
    res.json(meBody(verifySession(token)!));
  });

  /** The same signed cookie as the demo login, for an account that has just proved its password. */
  const startSession = (res: Response, uid: string, status: number) => {
    const token = signSession(uid);
    res.setHeader("Set-Cookie", sessionCookie(token));
    res.status(status).json({ user: meBody(verifySession(token)!) });
  };
  const sendAccountError = (res: Response, err: unknown) => {
    if (!(err instanceof AccountError)) throw err;
    res.status(err.status).json({ error: err.code, message: err.message });
  };

  r.post("/register", async (req, res) => {
    try {
      const { uid, role } = await getAccounts().register((req.body ?? {}) as Record<string, unknown>);
      if (role === "student") await opts.onRegister?.(uid); // a teacher has no learning record
      startSession(res, uid, 201);
    } catch (err) {
      sendAccountError(res, err);
    }
  });

  r.post("/password-login", async (req, res) => {
    const body = (req.body ?? {}) as { email?: unknown; password?: unknown };
    try {
      startSession(res, (await getAccounts().authenticate(body.email, body.password)).uid, 200);
    } catch (err) {
      sendAccountError(res, err);
    }
  });

  r.post("/logout", (_req, res) => {
    res.setHeader("Set-Cookie", clearedSessionCookie());
    res.json({ ok: true });
  });

  r.get("/me", requireAuth, (req, res) => {
    res.json(profileBody(req.auth!));
  });

  // Registered accounts only, and always the signed-in one: the demo profiles are shared, so nobody deletes them.
  r.delete("/account", requireAuth, async (req, res) => {
    const { uid, role } = req.auth!;
    try {
      if (!getAccounts().get(uid)) {
        res.status(403).json({ error: "demo_profile", message: "Demo profiles cannot be deleted." });
        return;
      }
      if (role === "student") await opts.onDeleteStudent?.(uid);
      await getAccounts().remove(uid);
      const memoryErased = role === "student" ? ((await opts.onStudentDeleted?.(uid)) ?? true) : true;
      res.setHeader("Set-Cookie", clearedSessionCookie());
      res.json({ deleted: true, ...(memoryErased ? {} : { memoryErased }) });
    } catch (err) {
      sendAccountError(res, err);
    }
  });

  // Boot-time probe for the UI: being signed out is a normal state, so answer 200
  // (a 401 here shows up as a console error on every first visit). /me keeps its 401.
  r.get("/session", (req, res) => {
    const claims = claimsFromRequest(req);
    if (!claims) {
      if (COOKIE_NAME in parseCookies(req.headers.cookie)) res.setHeader("Set-Cookie", clearedSessionCookie());
      res.json({ authenticated: false });
      return;
    }
    res.json(meBody(claims));
  });

  return r;
}
