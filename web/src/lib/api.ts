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

/** Sign in as an allowlisted student or teacher, setting the HttpOnly cookie. */
export function loginUser(userId: string): Promise<Me> {
  return postJson<Me>("/api/auth/login", { userId: userId.trim().toLowerCase() });
}

/** Clear the HttpOnly session cookie. */
export async function logoutUser(): Promise<void> {
  await postJson<{ ok: boolean }>("/api/auth/logout");
}
