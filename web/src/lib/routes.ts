/**
 * Readable addresses on the browser's own history API: /, /login, /student/<exam>/<subject> and
 * /teacher/<exam>/<subject>. The path only mirrors what is open. It never grants access: who the user is,
 * and a teacher's locked subject, always come from the signed cookie.
 */
import type { Me, SubjectId } from "./types";

export interface Route {
  kind: "home" | "login" | "student" | "teacher";
  /** as typed in the address bar: check it before using it */
  exam?: string;
  subject?: string;
}

/** Where a signed-in user belongs. `activeSubject` is the student's open subject; a teacher's is always the locked one. */
export function pathForUser(user: Pick<Me, "role" | "exam" | "subject">, activeSubject: SubjectId | null): string {
  const subject = user.role === "teacher" ? user.subject : activeSubject;
  return ["", user.role, user.exam, user.exam && subject].filter((part) => part !== null).join("/");
}

/** Anything unknown counts as home. */
export function parseRoute(pathname: string): Route {
  const [kind, exam, subject] = pathname.toLowerCase().split("/").filter(Boolean);
  if (kind === "login") return { kind };
  if (kind === "student" || kind === "teacher") return { kind, ...(exam ? { exam } : {}), ...(subject ? { subject } : {}) };
  return { kind: "home" };
}

/** pushState and replaceState tell nobody, so navigate() does. */
const listeners = new Set<() => void>();

/** Changes the address without loading anything. The current path is never added to the history twice. */
export function navigate(path: string, replace = false): void {
  if (window.location.pathname === path) return;
  if (replace) window.history.replaceState(null, "", path);
  else window.history.pushState(null, "", path);
  for (const listener of listeners) listener();
}

/** Calls back on every address change: navigate(), Back and Forward. */
export function subscribePath(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}
