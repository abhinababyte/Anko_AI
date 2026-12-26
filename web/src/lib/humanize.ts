import type { Bootstrap, Lang } from "./types";

/** `{name}` placeholders in a translated string. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key]) : all));
}

const titleCase = (key: string) => key.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/** A trap's title in the reader's language; readable words if this build doesn't know the key. */
export function trapTitle(key: string, bootstrap: Bootstrap | null, lang: Lang): string {
  const def = bootstrap?.misconceptions[key];
  return def ? (lang === "bn" ? def.titleBn : def.titleEn) : titleCase(key);
}

/**
 * Memory text as a person should read it: trap keys become titles and bank ids become topics.
 * (src/humanize.ts does the same on the server for text that goes through the tutor.)
 */
export function humanizeMemory(text: string, bootstrap: Bootstrap | null, lang: Lang): string {
  const topicOf = (id: string): string | undefined => {
    const topic = bootstrap?.questions.find((q) => q.id === id.toLowerCase())?.topic;
    if (!topic || lang === "en") return topic;
    return Object.values(bootstrap!.misconceptions).find((m) => m.topic === topic)?.topicBn ?? topic;
  };
  return text
    .replace(/WBJEEB\s+WBJEE\b/g, "WBJEE")
    .replace(/(?:\b(question|on question)\s+)?\b([a-z]+_\d+)\b(\s*:)?/gi, (all, noun: string | undefined, id: string, colon = "") => {
      const topic = topicOf(id);
      if (!topic) return all;
      if (!noun) return `${topic}${colon}`;
      if (colon) return `${noun}${colon}`; // "Question quad_2: Find …" → "Question: Find …"
      const on = /^on\s/i.test(noun) ? `${noun.slice(0, 2)} ${/^[aeiou]/i.test(topic) ? "an" : "a"} ` : "";
      return `${on}${topic} question`;
    })
    .replace(/\b[a-z]+(?:_[a-z]+)+\b/g, (key) => trapTitle(key, bootstrap, lang));
}
