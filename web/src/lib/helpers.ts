import { useEffect, useState } from "react";
import type { Lang } from "./types";

/** YYYY-MM-DD plus n days (UTC calendar arithmetic, same as the original demo button). */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function shortDate(iso: string | null | undefined): string {
  return iso ? String(iso).slice(0, 10) : "date unknown";
}

/** Read text aloud with the browser's speech synthesis (en-IN / bn-IN). */
export function speak(text: string, lang: Lang) {
  if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "bn" ? "bn-IN" : "en-IN";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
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
