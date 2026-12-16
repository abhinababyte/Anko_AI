/**
 * Stateless, HMAC-SHA256 signed HttpOnly session cookies.
 *
 * Token format: v1.<base64url(JSON claims)>.<base64url(HMAC-SHA256)>
 * Identity (uid + role) is derived strictly from the verified cookie, never from
 * req.body / req.query, and survives full server restarts.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import { STUDENT_PROFILES } from "./data.js";

export type Role = "student" | "teacher";

export interface SessionClaims {
  v: 1;
  uid: string;
  role: Role;
  iat: number;
  exp: number;
}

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
export const TEACHER_IDS: readonly string[] = Object.freeze(["teacher"]);

export const DISPLAY_NAMES: Readonly<Record<string, string>> = Object.freeze({
  ...Object.fromEntries(Object.values(STUDENT_PROFILES).map((p) => [p.id, p.name])),
  teacher: "Batch Teacher",
});

export function roleFor(userId: string): Role | null {
  if ((STUDENT_IDS as readonly string[]).includes(userId)) return "student";
  if ((TEACHER_IDS as readonly string[]).includes(userId)) return "teacher";
  return null;
}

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

export function signSession(
  userId: string,
  opts: { now?: number; ttlSeconds?: number } = {}
): string {
  const normalized = userId.trim().toLowerCase();
  const role = roleFor(normalized);
  if (!role) throw new Error("[auth] refusing to sign session for non-allowlisted user");
  const iat = opts.now ?? nowSeconds();
  const claims: SessionClaims = {
    v: 1,
    uid: normalized,
    role,
    iat,
    exp: iat + (opts.ttlSeconds ?? SESSION_TTL_SECONDS),
  };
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
  if (roleFor(claims.uid) !== claims.role) return null;
  return claims;
}

function isClaims(x: unknown): x is SessionClaims {
  if (!x || typeof x !== "object") return false;
  const c = x as Record<string, unknown>;
  return (
    c.v === 1 &&
    typeof c.uid === "string" &&
    (c.role === "student" || c.role === "teacher") &&
    Number.isInteger(c.iat) &&
    Number.isInteger(c.exp)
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

export function authRouter(): Router {
  const r = Router();
  r.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  r.post("/login", (req, res) => {
    const raw = (req.body as { userId?: unknown } | undefined)?.userId;
    const userId = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    const role = /^[a-z0-9_]{1,32}$/.test(userId) ? roleFor(userId) : null;
    if (!role) {
      res.status(401).json({ error: "unknown_user" });
      return;
    }
    res.setHeader("Set-Cookie", sessionCookie(signSession(userId)));
    res.json({
      authenticated: true,
      userId,
      role,
      displayName: DISPLAY_NAMES[userId] ?? userId,
    });
  });

  r.post("/logout", (_req, res) => {
    res.setHeader("Set-Cookie", clearedSessionCookie());
    res.json({ ok: true });
  });

  const meBody = ({ uid, role, exp }: SessionClaims) => ({
    authenticated: true,
    userId: uid,
    role,
    displayName: DISPLAY_NAMES[uid] ?? uid,
    expiresAt: new Date(exp * 1000).toISOString(),
  });

  r.get("/me", requireAuth, (req, res) => {
    res.json(meBody(req.auth!));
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
