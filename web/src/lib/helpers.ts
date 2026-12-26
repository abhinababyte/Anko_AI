import { useEffect, useState } from "react";
import type { BootstrapStudent, Lang } from "./types";

/** YYYY-MM-DD plus n days (UTC calendar arithmetic). */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function shortDate(iso: string | null | undefined): string {
  return iso ? String(iso).slice(0, 10) : "date unknown";
}

/** Read text aloud with the browser's speech synthesis (en-IN / bn-IN). */
export function speak(text: string, lang: Lang, onEnd?: () => void) {
  if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "bn" ? "bn-IN" : "en-IN";
  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => (typeof window !== "undefined" ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * Resolve a typed student ID or name against the bootstrap roster.
 * Falls back to the trimmed lowercase input so unknown IDs reach `/api/auth/login` for server 401 validation.
 */
export function resolveStudentInput(raw: string, students: BootstrapStudent[]): string {
  const q = raw.trim().toLowerCase();
  if (!q) return "";
  const exactId = students.find((s) => s.id.toLowerCase() === q);
  if (exactId) return exactId.id;
  const exactName = students.find((s) => s.name.toLowerCase() === q);
  if (exactName) return exactName.id;
  const firstMatches = students.filter((s) => s.name.split(" ")[0]?.toLowerCase() === q);
  if (firstMatches.length === 1) return firstMatches[0]!.id;
  return q;
}

/** Whole calendar days from one YYYY-MM-DD to another; negative when `to` is earlier. */
export function dayDelta(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) || 0;
}

export const localDigits = (n: number | string, lang: Lang) => (lang === "bn" ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]!) : String(n));
