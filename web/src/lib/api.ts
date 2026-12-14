import type { Me } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown
  ) {
    super(message);
  }
}

/** JSON fetch with the HttpOnly session cookie (same-origin). Throws ApiError on non-2xx. */
export async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const res = await fetch(url, {
    credentials: "same-origin",
    ...init,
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
    const b = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(b.message || b.error || `Request failed (${res.status})`, res.status, data);
  }
  return data as T;
}

export const postJson = <T>(url: string, body: unknown = {}) => api<T>(url, { method: "POST", body: JSON.stringify(body) });

/*
 * The demo signs in as one user at a time (a student, or "teacher") with a signed HttpOnly cookie.
 * ensureAuth() makes sure the cookie belongs to `userId` before a request, and serialises switches
 * so a student request never races a teacher login.
 */
let currentUid: string | null = null;
let chain: Promise<unknown> = Promise.resolve();

export function ensureAuth(userId: string): Promise<void> {
  const run = chain.then(async () => {
    if (currentUid === userId) return;
    try {
      const me = await api<Me>("/api/auth/me");
      currentUid = me.userId;
      if (me.userId === userId) return;
    } catch {
      // 401: not signed in yet
    }
    await postJson<Me>("/api/auth/login", { userId });
    currentUid = userId;
  });
  chain = run.catch(() => {});
  return run;
}

/** Call after a request reports 401/403, so the next ensureAuth re-checks the cookie. */
export function forgetAuthCache() {
  currentUid = null;
}

export async function asUser<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  await ensureAuth(userId);
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      forgetAuthCache();
      await ensureAuth(userId);
      return fn();
    }
    throw err;
  }
}
