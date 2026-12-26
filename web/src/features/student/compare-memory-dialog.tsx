import { ArrowRight, Brain, CalendarDays, Check, CircleSlash, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useState, type ReactNode } from "react";
import { ErrorBanner, StudentQuote, Tag } from "@/components/bits";
import { MemoryText } from "@/components/memory-text";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { openTutorSession, type TutorOpenScope } from "@/lib/api";
import { chapterTitle, examName, subjectName } from "@/lib/curriculum";
import { errorMessage, localDigits } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import type { TutorSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const MAX_CUES = 3;
/** The server's stand-in sentences for "nothing recalled" (src/tutor.ts): not cues, so never shown as one. */
const EMPTY_BRIEFING = /^(Nothing is known about this user yet|No shared batch syllabus)/;

/** The individual notes in a briefing. Geniffy lists them as "- …" under short headings. */
function cueLines(briefing: string | null): string[] {
  const text = briefing?.trim() ?? "";
  if (!text || EMPTY_BRIEFING.test(text)) return [];
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const bullets = lines.filter((l) => /^[-•*]\s/.test(l));
  return (bullets.length > 0 ? bullets : lines).map((l) => l.replace(/^[-•*]\s+/, ""));
}

const COMMON_WORDS = new Set(["with", "when", "from", "into", "that", "this", "instead", "using"]);
const words = (text: string) => (text.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/s$/, "")).filter((w) => !COMMON_WORDS.has(w));

/**
 * Notes about this problem first. The class memory is shared by every exam, so its first lines can be
 * about another subject. Falls back to the briefing's own order when nothing matches.
 */
function relevantCues(cues: string[], context: string): string[] {
  const wanted = new Set(words(context));
  const scored = cues.map((cue) => ({ cue, score: new Set(words(cue).filter((w) => wanted.has(w))).size }));
  const hits = scored.filter((c) => c.score > 0).sort((a, b) => b.score - a.score);
  return (hits.length > 0 ? hits : scored).slice(0, MAX_CUES).map((c) => c.cue);
}

/** Past notes this briefing really used: recalled lines, or at least the tracked mistake it opens on. */
const recalledCount = ({ memoryPromptPreview: p, evidenceCard }: TutorSession) =>
  Math.max(cueLines(p.studentBriefing).length + cueLines(p.batchBriefing).length, evidenceCard ? 1 : 0);

/** One live, read-only briefing. Refetches each time the dialog opens; `retry` repeats a failed request. */
function useBriefing(scope: TutorOpenScope, memoryEnabled: boolean) {
  const [session, setSession] = useState<TutorSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { subjectId, chapterId, topic, sessionDate, language } = scope;

  useEffect(() => {
    const ctrl = new AbortController();
    setSession(null);
    setError(null);
    openTutorSession({ subjectId, chapterId, topic, sessionDate, language }, memoryEnabled, ctrl.signal)
      .then((data) => !ctrl.signal.aborted && setSession(data))
      .catch((err) => !ctrl.signal.aborted && setError(errorMessage(err)));
    return () => ctrl.abort();
  }, [subjectId, chapterId, topic, sessionDate, language, memoryEnabled, attempt]);

  return { session, error, retry: () => setAttempt((n) => n + 1) };
}

/**
 * Read-only "memory OFF vs. ON" comparison: two live /api/tutor/open briefings for the scope the
 * student is practising. It keeps its own state, so the open problem and any typed work stay as they are.
 */
export function CompareMemoryDialog({
  open,
  onOpenChange,
  scope,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: TutorOpenScope;
}) {
  const { t } = useApp();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-chalkboard/45 backdrop-blur-[1px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          data-testid="compare-memory-dialog"
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1rem)] w-[min(1080px,calc(100vw-1rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[14px] border border-line-2 bg-paper-sheet shadow-[var(--shadow-float)] outline-none sm:max-h-[calc(100dvh-3rem)] sm:w-[min(1080px,calc(100vw-3rem))]"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border bg-background/80 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <Dialog.Title className="font-editorial text-lg leading-tight font-semibold tracking-[-0.015em] [overflow-wrap:anywhere]">
                {t("compareTitle")}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-xs text-muted-foreground">{t("compareDesc")}</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="sm" className="h-8 shrink-0 px-2" aria-label={t("compareClose")}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {/* Radix mounts this only while the dialog is open, so a closed dialog requests nothing */}
          <Comparison scope={scope} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type Briefing = ReturnType<typeof useBriefing>;

function Comparison({ scope }: { scope: TutorOpenScope }) {
  const off = useBriefing(scope, false);
  const on = useBriefing(scope, true);
  return (
    <>
      <DeltaStrip off={off} on={on} />
      <div className="grid min-h-0 grid-cols-1 gap-3 overflow-y-auto p-3 sm:p-4 md:grid-cols-2 md:gap-4">
        <BriefingPanel briefing={off} on={false} />
        <BriefingPanel briefing={on} on />
      </div>
    </>
  );
}

/** The whole difference in one line. Each number comes from its own side; "—" when that side failed. */
function DeltaStrip({ off, on }: { off: Briefing; on: Briefing }) {
  const { t, lang } = useApp();
  const count = (b: Briefing) => (b.session ? localDigits(recalledCount(b.session), lang) : b.error ? "—" : "…");
  const n = on.session ? recalledCount(on.session) : 0;
  const after = !on.session ? (on.error ? "—" : "…") : t(on.session.evidenceCard ? "cmpTargeted" : "cmpAdaptive");
  const arrow = <ArrowRight className="size-3.5 shrink-0 text-faint" aria-hidden="true" />;
  return (
    <div
      role="group"
      aria-label={t("cmpDeltaLabel")}
      data-testid="compare-delta"
      className="tnum flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-border bg-paper-2 px-4 py-2 text-sm font-semibold sm:px-5"
    >
      <span className="inline-flex items-center gap-1.5">
        <span className="text-muted-foreground">{count(off)}</span>
        {arrow}
        <strong className="text-emerald">{count(on)}</strong>
        <span className="text-xs font-medium text-ink-2">{t(n === 1 ? "cmpDeltaOne" : "cmpDeltaMany")}</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="text-muted-foreground">{t("cmpGeneric")}</span>
        {arrow}
        <strong className="text-terra">{after}</strong>
      </span>
    </div>
  );
}

function BriefingPanel({ briefing, on }: { briefing: Briefing; on: boolean }) {
  const { t, lang } = useApp();
  const { session, error, retry } = briefing;
  const n = session ? recalledCount(session) : 0;
  const Icon = on ? Brain : CircleSlash;

  return (
    <section
      aria-label={t(on ? "compareOnTitle" : "compareOffTitle")}
      aria-busy={!session && !error}
      data-testid={on ? "compare-on" : "compare-off"}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-[12px] border", on ? "border-line-2 border-t-[3px] border-t-primary bg-white shadow-[var(--shadow-card)]" : "border-dashed border-line-2 bg-paper-2/70")}
    >
      <h3
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 text-sm font-bold",
          on ? "border-teal-line bg-cobalt-tint text-primary" : "border-dashed border-line-2 text-muted-foreground"
        )}
      >
        <span className="inline-flex items-center gap-2">
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          {t(on ? "compareOnTitle" : "compareOffTitle")}
        </span>
        {session && (
          <span data-testid="compare-count">
            <Tag tone={on && n > 0 ? "mastered" : "neutral"}>
              {n === 0 ? t("cmpZero") : fill(t(n === 1 ? "cmpNotesOne" : "cmpNotes"), { n: localDigits(n, lang) })}
            </Tag>
          </span>
        )}
      </h3>
      <div className="flex flex-1 flex-col gap-3.5 p-4">
        {error ? (
          <ErrorBanner message={error} onRetry={retry} retryLabel={t("retryBtn")} />
        ) : session ? (
          <BriefingBody session={session} on={on} />
        ) : (
          <div role="status" className="flex flex-col gap-3">
            <span className="sr-only">{t("compareLoading")}</span>
            <Skeleton className="h-6 w-2/5" />
            <Skeleton className="h-24 w-full rounded-[10px]" />
            <Skeleton className="h-16 w-full rounded-[10px]" />
            <Skeleton className="h-20 w-full rounded-[10px]" />
          </div>
        )}
      </div>
    </section>
  );
}

function BriefingBody({ session, on }: { session: TutorSession; on: boolean }) {
  const { t, lang, bootstrap } = useApp();
  const bn = lang === "bn";
  const { question: q, evidenceCard: card, memoryPromptPreview: preview } = session;
  const chapter = session.scope.chapters.find((c) => c.id === q.chapterId);
  const trap = bootstrap?.misconceptions[session.targetedMisconceptionId ?? q.misconceptionId];
  // briefings are written in English, so match on the English names whatever the UI language
  const cueContext = [q.topic, trap?.titleEn, chapter?.titleEn, bootstrap?.subjects[q.subjectId]?.nameEn].filter(Boolean).join(" ");
  const source = [examName(bootstrap, q.examId, lang), subjectName(bootstrap, q.subjectId, lang), chapter && chapterTitle(chapter, lang)].filter(Boolean).join(" · ");

  return (
    <>
      {card ? (
        <div className="rounded-[10px] border border-amber-line bg-amber-tint px-3 py-2.5 text-xs text-ink-2 [overflow-wrap:anywhere]">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-bold text-terra">
              <CalendarDays className="size-3.5 text-amber" aria-hidden="true" />
              {t("compareRecallActive")}
            </span>
            <span className="font-semibold">{bn ? card.daysAgoText.bn : card.daysAgoText.en}</span>
          </p>
          <p className="mt-1.5 text-sm font-semibold text-foreground">
            {t("compareReviewing")}: {bn ? card.titleBn : card.titleEn}
          </p>
          <p className="mt-1">
            {t("evidenceYouAnswered")}: <strong className="mistake-wash font-mono text-terra">“{card.lastAnswer}”</strong>
          </p>
          {card.lastReasoning && (
            <p>
              {t("evidenceYourReasoning")}: <StudentQuote text={card.lastReasoning} />
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-1.5">
          <Tag tone={on ? "cobalt" : "neutral"}>{t(on ? "compareAdaptive" : "compareGeneric")}</Tag>
          {on && <p className="text-xs text-muted-foreground">{t("compareNoTrap")}</p>}
        </div>
      )}
      {session.chapterFallback && <p className="text-xs text-muted-foreground">{t("chapterFallbackNote")}</p>}

      <Block label={t("compareProblem")}>
        <p className={cn("font-editorial tnum text-[1.08rem] leading-snug font-semibold", on ? "text-foreground" : "text-muted-foreground")}>{bn ? q.promptBn : q.promptEn}</p>
        <p className="mt-1 text-xs text-muted-foreground">{source}</p>
      </Block>

      <Block label={t("compareOpener")}>
        <p className={cn("text-sm leading-snug", on ? "text-ink-2" : "text-muted-foreground")}>{session.tutorGreeting}</p>
      </Block>

      <Block label={t("compareCues")} className="border-t border-border pt-3">
        {on ? (
          <div className="flex flex-col gap-2.5">
            <CueList title={t("comparePersonal")} cues={cueLines(preview.studentBriefing)} context={cueContext} empty={t("compareNoPersonal")} />
            <CueList title={t("compareBatch")} cues={cueLines(preview.batchBriefing)} context={cueContext} empty={t("compareNoBatch")} />
          </div>
        ) : (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <CircleSlash className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden="true" />
            {t("compareNoCues")}
          </p>
        )}
      </Block>
    </>
  );
}

function Block({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 [overflow-wrap:anywhere]", className)}>
      <h4 className="mb-1 text-xs font-bold text-muted-foreground">{label}</h4>
      {children}
    </div>
  );
}

function CueList({ title, cues, context, empty }: { title: string; cues: string[]; context: string; empty: string }) {
  const { t } = useApp();
  const shown = relevantCues(cues, context);
  const extra = cues.length - shown.length;
  return (
    <div className="text-xs text-ink-2">
      <h5 className="font-semibold text-foreground">{title}</h5>
      {cues.length === 0 ? (
        <p className="mt-0.5 text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-1.5 flex flex-col gap-1.5">
          {shown.map((cue, i) => (
            <li key={i} data-testid="matched-note" className="flex items-start gap-1.5 rounded-[8px] border border-emerald-line bg-emerald-tint/60 px-2.5 py-1.5">
              <Check className="mt-0.5 size-3 shrink-0 text-emerald" aria-hidden="true" />
              <span className="line-clamp-2 min-w-0">
                <MemoryText text={cue} />
              </span>
            </li>
          ))}
          {extra > 0 && (
            <li className="text-muted-foreground">
              +{extra} {t("compareMore")}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
