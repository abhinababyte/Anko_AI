import type { Doubt, ExamId, Lang, Me, MemoryHistoryResponse, NewAccount, Profile, SubjectId, TutorSession } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown
  ) {
    super(message);
  }
}

let unauthorizedHandler: (() => void) | null = null;

/** Register a callback invoked when an authenticated route returns 401. */
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

/**
 * JSON / FormData fetch with HttpOnly session cookies (`credentials: "include"`).
 * Throws ApiError on non-2xx responses.
 */
export async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: isForm ? init.headers : { "Content-Type": "application/json", ...init.headers },
  });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith("/api/auth/")) {
      unauthorizedHandler?.();
    }
    const b = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(b.message || b.error || `Request failed (${res.status})`, res.status, data);
  }
  return data as T;
}

export const postJson = <T>(url: string, body: unknown = {}, init: RequestInit = {}) =>
  api<T>(url, { ...init, method: "POST", body: JSON.stringify(body) });

/**
 * Check the active cookie session. Returns null when signed out.
 * Uses /api/auth/session, which answers 200 { authenticated: false } instead of a 401,
 * so a first visit doesn't log a failed request in the console.
 */
export async function fetchMe(signal?: AbortSignal): Promise<Me | null> {
  try {
    const me = await api<Me | { authenticated: false }>("/api/auth/session", { signal });
    return me.authenticated ? (me as Me) : null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export interface LoginScope {
  /** student: their exam; teacher: the exam to lock */
  exam?: ExamId;
  /** teacher only: the one subject to lock */
  subject?: SubjectId;
}

/**
 * Sign in as an allowlisted student or teacher, setting the HttpOnly cookie. The server binds
 * the exam (and, for teachers, the single subject) into the signed cookie and answers
 * 400 / 401 / 403 with a readable `message` when the pair is not allowed.
 */
export function loginUser(userId: string, scope: LoginScope = {}): Promise<Me> {
  return postJson<Me>("/api/auth/login", { userId: userId.trim().toLowerCase(), ...scope });
}

/** Create a student or teacher account; the server signs it in with the same HttpOnly cookie. */
export async function registerAccount(account: NewAccount): Promise<Me> {
  return (await postJson<{ user: Me }>("/api/auth/register", account)).user;
}

/** Sign in to a registered account. A wrong password and an unknown email get the same 401. */
export async function passwordLogin(email: string, password: string): Promise<Me> {
  return (await postJson<{ user: Me }>("/api/auth/password-login", { email, password })).user;
}

/** What the student is practising: everything /api/tutor/open needs besides the memory flag. */
export interface TutorOpenScope {
  subjectId: SubjectId | null;
  /** "auto" or a chapter id */
  chapterId: string;
  topic: string;
  sessionDate: string;
  language: Lang;
}

/** Open a tutor briefing for a scope, with or without memory. Read-only: it never saves an attempt. */
export function openTutorSession(scope: TutorOpenScope, memoryEnabled: boolean, signal?: AbortSignal): Promise<TutorSession> {
  const chapterId = scope.chapterId || "auto";
  return postJson<TutorSession>(
    "/api/tutor/open",
    {
      ...(scope.subjectId ? { subjectId: scope.subjectId } : {}),
      chapterId,
      // the legacy topic hint only applies while the chapter is on Auto (Arjun's "Fractions" demo)
      topic: chapterId === "auto" ? scope.topic : "auto",
      sessionDate: scope.sessionDate,
      language: scope.language,
      memoryEnabled,
    },
    { signal }
  );
}

/** The versions Geniffy links to one memory in the signed-in student's own space. Read-only. */
export function fetchMemoryHistory(memoryId: number, signal?: AbortSignal): Promise<MemoryHistoryResponse> {
  return api<MemoryHistoryResponse>(`/api/memory/${memoryId}/history`, { signal });
}

/** Same-origin URL of an official per-subject syllabus PDF (cookie-protected on the server). */
export function syllabusPdfUrl(exam: ExamId, subject: SubjectId, download = false): string {
  const q = new URLSearchParams({ exam, subject });
  if (download) q.set("download", "1");
  return `/api/syllabus/pdf?${q.toString()}`;
}

/** The signed-in person's own details, with the email of a registered account. */
export const fetchProfile = () => api<Profile>("/api/auth/me");

/** Delete the signed-in registered account and everything it owns. The server refuses this for demo profiles. */
export const deleteAccount = () => api<{ deleted: boolean }>("/api/auth/account", { method: "DELETE" });

function doubtForm(fields: Record<string, string>, image: File | null): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  if (image) form.append("image", image);
  return form;
}

/** The student's own doubts in one subject. */
export const fetchMyDoubts = (subject: SubjectId) =>
  api<{ doubts: Doubt[]; answeredCount: number }>(`/api/doubts/mine?subject=${encodeURIComponent(subject)}`);

/** Doubts of the teacher's locked exam and subject; the server decides which. */
export const fetchTeacherDoubts = () => api<{ doubts: Doubt[]; openCount: number }>("/api/doubts/teacher");

export const sendDoubt = (subject: SubjectId, questionText: string, image: File | null) =>
  api<{ doubt: Doubt }>("/api/doubts", { method: "POST", body: doubtForm({ subject, questionText }, image) });

export const answerDoubt = (id: string, solutionText: string, image: File | null) =>
  api<{ doubt: Doubt }>(`/api/doubts/${encodeURIComponent(id)}/answer`, { method: "POST", body: doubtForm({ solutionText }, image) });

/** Same-origin URL of a doubt's photo; the server checks the cookie on every request. */
export const doubtImageUrl = (id: string, kind: "question" | "solution") => `/api/doubts/${encodeURIComponent(id)}/image/${kind}`;

/** Clear the HttpOnly session cookie. */
export async function logoutUser(): Promise<void> {
  await postJson<{ ok: boolean }>("/api/auth/logout");
}
