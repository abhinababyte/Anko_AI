/**
 * Keeps internal names out of anything a person reads. Geniffy memories quote the message we saved
 * ("Question quad_2: …"), so recalled notes, and replies an LLM writes from them, can carry bank ids
 * and misconception keys. Saved data is never changed: this runs only on text about to be shown or prompted.
 */
import { MISCONCEPTIONS, QUESTION_BANK, type Language } from "./data.js";

const TOPIC_OF = new Map(
  QUESTION_BANK.map((q) => [q.id.toLowerCase(), { en: q.topic, bn: MISCONCEPTIONS[q.misconceptionId]?.topicBn ?? q.topic }])
);
const alternatives = (ids: Iterable<string>) => [...ids].sort((a, b) => b.length - a.length).join("|");
const ID = `\`?\\b(${alternatives(TOPIC_OF.keys())})\\b\`?`;
const KEY_RE = new RegExp(`\`?\\b(${alternatives(Object.keys(MISCONCEPTIONS))})\\b\`?`, "gi");
const BRACKETED_RE = new RegExp(`\\s*\\((?:question\\s+)?${ID}\\)`, "gi");
const LABEL_RE = new RegExp(`(question|প্রশ্ন)\\s+${ID}(?=\\s*:)`, "gi");
const PHRASE_RE = new RegExp(`(?:\\b(on|in|for|to|about)\\s+)?(question|প্রশ্ন)\\s+${ID}`, "gi");
const BARE_RE = new RegExp(ID, "gi");

export function humanizeIds(text: string, language: Language = "en"): string {
  const topic = (id: string) => TOPIC_OF.get(id.toLowerCase())![language];
  return text
    .replace(/WBJEEB\s+WBJEE\b/g, "WBJEE") // titles of files uploaded before the label was fixed
    .replace(BRACKETED_RE, "")
    .replace(LABEL_RE, "$1")
    .replace(PHRASE_RE, (_m, preposition: string | undefined, _noun: string, id: string) => {
      const name = topic(id);
      if (language === "bn") return `${preposition ? `${preposition} ` : ""}${name} প্রশ্ন`;
      return preposition ? `${preposition} ${/^[aeiou]/i.test(name) ? "an" : "a"} ${name} question` : `${name} question`;
    })
    .replace(BARE_RE, (_m, id: string) => topic(id))
    .replace(KEY_RE, (_m, key: string) => {
      const def = MISCONCEPTIONS[key.toLowerCase()]!;
      return language === "bn" ? def.titleBn : def.titleEn;
    });
}

/** "1 student", "3 students"; Bengali counts people with জন and has no plural form. */
export function studentCount(n: number): string {
  return `${n} ${n === 1 ? "student" : "students"}`;
}

/** A syllabus rule without its own "Rule:" / "Core Rule (…):" / "নিয়ম:" label, because every caller adds one. */
export function stripRuleLabel(line: string): string {
  return line.replace(/^(?:\s*(?:(?:core\s+)?rule(?:\s*\([^)]*\))?|নি(?:\u09df|\u09af\u09bc)ম)\s*:\s*)+/i, "").trim();
}
