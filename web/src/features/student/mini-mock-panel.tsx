import { BookOpenCheck, CalendarCheck, Check, ChevronDown, CircleSlash, Loader2, Pause, Play, RefreshCw, Timer, TriangleAlert, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ErrorBanner, Tag } from "@/components/bits";
import { TextInput } from "@/components/field-controls";
import { Skeleton } from "@/components/skeleton";
import { VoiceMicButton, joinSpoken } from "@/components/voice-mic-button";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api";
import { subjectName } from "@/lib/curriculum";
import { errorMessage, localDigits } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import type { I18nKey } from "@/lib/i18n";
import type { Confidence, Lang, MiniMock, MiniMockItemResult, MiniMockQuestion, MiniMockResult, MockSelectionReason, SubjectId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";
import { ConfidenceToggle, McqOptions, MemoryToggle } from "./practice-controls";

const REASON: Record<MockSelectionReason, { label: I18nKey; tone: "err" | "active" | "mastered" | "cobalt" | "neutral" }> = {
  blind_spot_priority: { label: "mockReasonBlindSpot", tone: "err" },
  active_trap: { label: "mockReasonActive", tone: "active" },
  retention_check: { label: "mockReasonRetention", tone: "mastered" },
  syllabus_practice: { label: "mockReasonSyllabus", tone: "cobalt" },
  generic_practice: { label: "mockReasonGeneric", tone: "neutral" },
};

interface Draft {
  answer: string;
  reasoning: string;
  confidence: Confidence | null;
}
const EMPTY: Draft = { answer: "", reasoning: "", confidence: null };

const pick = (lang: Lang, en: string, bn: string) => (lang === "bn" ? bn : en);

function clock(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Five questions, one submission, then a scorecard and a 3-day plan. Grading is done by the server. */
export function MiniMockPanel({
  subjectId,
  sessionDate,
  active,
  onSaved,
}: {
  subjectId: SubjectId | null;
  sessionDate: string;
  /** false while the student is on the Practice tab: answers are kept, the timer waits */
  active: boolean;
  /** Called after a Memory ON submit, so the rail can show the new traps. */
  onSaved: () => void;
}) {
  const { t, lang, memoryEnabled } = useApp();
  const [mock, setMock] = useState<MiniMock | null>(null);
  const [result, setResult] = useState<MiniMockResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const requestId = useRef(0);
  /** questions of earlier sets, so "Generate Fresh Set" brings new ones */
  const shown = useRef<string[]>([]);
  const topRef = useRef<HTMLElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const dateRef = useRef(sessionDate);
  dateRef.current = sessionDate;

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const next = await postJson<MiniMock>("/api/tutor/mock", {
        ...(subjectId ? { subjectId } : {}),
        sessionDate: dateRef.current,
        memoryEnabled,
        excludeQuestionIds: shown.current,
      });
      if (id !== requestId.current) return;
      shown.current = [...shown.current, ...next.questions.map((q) => q.questionId)].slice(-75);
      setMock(next);
      setResult(null);
      setDrafts({});
      setMissing(new Set());
      setSubmitError(null);
      setElapsed(0);
      setPaused(false);
    } catch (err) {
      if (id === requestId.current) setError(errorMessage(err));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [subjectId, memoryEnabled]);

  useEffect(() => {
    void load();
    return () => {
      requestId.current++; // a late answer for an old subject must not replace the new set
    };
  }, [load]);

  // A new session date changes what is fading. An untouched set is rebuilt for it; answers are never thrown away.
  const untouched = mock !== null && !result && Object.keys(drafts).length === 0;
  const rebuildFor = useRef(() => {});
  rebuildFor.current = () => {
    if (!untouched || !mock.memoryEnabled) return;
    const unused = new Set(mock.questions.map((q) => q.questionId));
    shown.current = shown.current.filter((id) => !unused.has(id)); // never worked on, so they may come back
    void load();
  };
  const builtFor = useRef(sessionDate);
  useEffect(() => {
    if (builtFor.current === sessionDate) return;
    builtFor.current = sessionDate;
    rebuildFor.current();
  }, [sessionDate]);

  const ticking = active && !paused && !loading && !submitting && Boolean(mock) && !result;
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  const questions = mock?.questions ?? [];
  const answered = questions.filter((q) => drafts[q.questionId]?.answer.trim()).length;

  const update = (id: string, patch: Partial<Draft>) => {
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] ?? EMPTY), ...patch } }));
    if (patch.answer?.trim() && missing.has(id)) {
      setMissing((m) => new Set([...m].filter((x) => x !== id)));
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!mock || submitting) return;
    const empty = questions.filter((q) => !drafts[q.questionId]?.answer.trim()).map((q) => q.questionId);
    setMissing(new Set(empty));
    if (empty.length > 0) {
      const card = cards.current.get(empty[0]!);
      card?.scrollIntoView({ block: "center", behavior: "smooth" });
      card?.querySelector<HTMLElement>("input, [role=radio]")?.focus({ preventScroll: true });
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await postJson<MiniMockResult>("/api/tutor/mock/submit", {
        items: questions.map((q) => {
          const d = drafts[q.questionId]!;
          return { questionId: q.questionId, studentAnswer: d.answer, reasoning: d.reasoning, ...(d.confidence ? { confidence: d.confidence } : {}) };
        }),
        sessionDate,
        language: lang,
        memoryEnabled: mock.memoryEnabled,
      });
      setResult(res);
      topRef.current?.scrollIntoView({ block: "start" });
      if (res.savedToMemory) onSaved();
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const freshButton = (
    <Button type="button" variant="outline" size="xs" className="h-8 bg-white px-2.5 text-xs" onClick={() => void load()} disabled={loading || submitting}>
      <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
      {t("mockFresh")}
    </Button>
  );

  return (
    <section
      ref={topRef}
      aria-label={t("modeMock")}
      data-testid="mini-mock"
      className={cn(
        "mt-2 min-w-0 scroll-mt-20 rounded-[14px] border",
        memoryEnabled ? "border-border bg-white shadow-[var(--shadow-card)]" : "border-dashed border-line-2 bg-paper-2/65"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-[14px] border-b border-border bg-background/70 px-4 py-2 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <MemoryToggle disabled={submitting} />
          {!result && mock && (
            <span className="tnum text-xs font-semibold text-muted-foreground">
              {t("mockAnswered").replace("{n}", String(answered)).replace("{total}", String(questions.length))}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-border bg-white pr-1 pl-2.5 text-xs font-semibold text-ink-2">
            <Timer className="size-3.5 text-primary" aria-hidden="true" />
            <span role="timer" aria-label={t("mockTimer")} className="tnum font-mono text-[0.8rem]">
              {clock(elapsed)}
            </span>
            {!result && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                disabled={!mock || loading}
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[5px] px-1.5 text-primary hover:bg-cobalt-tint focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
              >
                {paused ? <Play className="size-3" aria-hidden="true" /> : <Pause className="size-3" aria-hidden="true" />}
                {t(paused ? "mockResume" : "mockPause")}
              </button>
            )}
          </span>
          {freshButton}
        </div>
      </div>

      <div className="p-4 sm:px-5">
        {!memoryEnabled && (
          <p className="mb-3 flex items-center gap-2 rounded-[10px] border border-dashed border-line-2 bg-paper px-3 py-1.5 text-xs font-semibold text-ink-2">
            <CircleSlash className="size-4 shrink-0 text-faint" aria-hidden="true" />
            {t("mockOffNote")}
          </p>
        )}
        {error && <ErrorBanner message={error} onRetry={() => void load()} retryLabel={t("retryBtn")} className="mb-3" />}

        {!mock && loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-[12px]" />
            <Skeleton className="h-28 w-full rounded-[12px]" />
            <Skeleton className="h-28 w-full rounded-[12px]" />
          </div>
        ) : result ? (
          <MockReport result={result} seconds={elapsed} />
        ) : (
          mock && (
            <form onSubmit={submit} noValidate className={cn("transition-opacity", loading && "pointer-events-none opacity-60")}>
              <ol className="flex flex-col gap-3">
                {questions.map((q, i) => (
                  <li key={q.questionId}>
                    <QuestionCard
                      n={i + 1}
                      q={q}
                      draft={drafts[q.questionId] ?? EMPTY}
                      missing={missing.has(q.questionId)}
                      disabled={submitting}
                      onChange={(patch) => update(q.questionId, patch)}
                      cardRef={(el) => {
                        if (el) cards.current.set(q.questionId, el);
                        else cards.current.delete(q.questionId);
                      }}
                    />
                  </li>
                ))}
              </ol>
              {submitError && <ErrorBanner message={submitError} className="mt-3" />}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <span className={cn("text-xs font-medium", missing.size ? "font-semibold text-destructive" : "text-muted-foreground")} role="status">
                  {missing.size ? t("mockMissing").replace("{n}", String(missing.size)) : t(memoryEnabled ? "mockWillSave" : "mockWontSave")}
                </span>
                <Button type="submit" className="h-10 w-full px-5 sm:w-auto" disabled={submitting || loading}>
                  {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  {t(submitting ? "mockChecking" : "mockSubmit")}
                </Button>
              </div>
            </form>
          )
        )}
      </div>
    </section>
  );
}

function QuestionCard({
  n,
  q,
  draft,
  missing,
  disabled,
  onChange,
  cardRef,
}: {
  n: number;
  q: MiniMockQuestion;
  draft: Draft;
  missing: boolean;
  disabled: boolean;
  onChange: (patch: Partial<Draft>) => void;
  cardRef: (el: HTMLElement | null) => void;
}) {
  const { t, lang, chipLang, bootstrap } = useApp();
  const reason = REASON[q.selectionReason];
  const id = `mock-${q.questionId}`;
  return (
    <article
      ref={cardRef}
      aria-labelledby={`${id}-prompt`}
      data-testid="mock-question"
      data-question={q.questionId}
      data-reason={q.selectionReason}
      className={cn(
        "min-w-0 rounded-[12px] border bg-white p-3.5 transition-[border-color,box-shadow]",
        missing ? "border-destructive shadow-[0_0_0_1px_var(--destructive)]" : "border-border"
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="tnum font-mono text-xs font-bold text-muted-foreground">{n}.</span>
        {q.retentionPercent !== undefined ? (
          <Tag tone={q.retentionPercent < 40 ? "err" : "active"}>{fill(t("mockNeedsRefresh"), { n: localDigits(q.retentionPercent, lang) })}</Tag>
        ) : (
          <Tag tone={reason.tone}>{t(reason.label)}</Tag>
        )}
        <span className="min-w-0 text-[0.7rem] font-medium text-muted-foreground [overflow-wrap:anywhere]">
          {subjectName(bootstrap, q.subjectId, lang)} · {pick(lang, q.topic, q.topicBn)} · {q.examSourceBadge}
        </span>
      </div>
      <h3
        id={`${id}-prompt`}
        lang={lang === "bn" ? "bn" : undefined}
        className="mt-1.5 text-[1.02rem] leading-snug font-semibold text-foreground [overflow-wrap:anywhere]"
      >
        {pick(lang, q.promptEn, q.promptBn)}
      </h3>

      <div className="mt-2.5">
        {q.questionFormat === "mcq" && q.options ? (
          <McqOptions options={q.options} answer={draft.answer} disabled={disabled} onSelect={(answer) => onChange({ answer })} />
        ) : (
          <TextInput
            id={`${id}-answer`}
            aria-label={t("answerLabel")}
            errorId={`${id}-error`}
            hasError={missing}
            className="h-9 bg-white font-mono text-[0.95rem] font-bold"
            value={draft.answer}
            onChange={(e) => onChange({ answer: e.target.value })}
            placeholder={t("answerPlaceholder")}
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            disabled={disabled}
          />
        )}
      </div>
      {missing && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-semibold text-destructive">
          {t("errAnswerRequired")}
        </p>
      )}

      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex min-w-0 gap-1.5 sm:flex-1">
          <TextInput
            id={`${id}-reasoning`}
            aria-label={t("mockReasoning")}
            className="h-9 bg-white text-sm"
            value={draft.reasoning}
            onChange={(e) => onChange({ reasoning: e.target.value })}
            placeholder={t("mockReasoning")}
            autoComplete="off"
            maxLength={2000}
            disabled={disabled}
          />
          <VoiceMicButton
            compact
            langMode={chipLang ?? lang}
            disabled={disabled}
            onTranscript={(text) => onChange({ reasoning: joinSpoken(draft.reasoning, text, 2000) })}
          />
        </div>
        <ConfidenceToggle value={draft.confidence} onChange={(confidence) => onChange({ confidence })} disabled={disabled} />
      </div>
    </article>
  );
}

function MockReport({ result, seconds }: { result: MiniMockResult; seconds: number }) {
  const { t, lang, bootstrap, geniffy } = useApp();
  const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
  return (
    <div className="flex flex-col gap-4" data-testid="mock-report">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-[12px] border border-border bg-background/60 px-4 py-3.5 sm:px-5">
        <div>
          <div className="text-xs font-semibold text-muted-foreground">{t("mockScore")}</div>
          <div data-testid="mock-score" className="font-editorial tnum text-[2.6rem] leading-none font-semibold tracking-[-0.03em] text-foreground">
            {result.score} <span className="text-[1.5rem] text-muted-foreground">/ {result.total}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Tag tone={pct >= 80 ? "ok" : pct >= 50 ? "cobalt" : "active"}>{pct}%</Tag>
          <Tag tone="neutral">
            <Timer className="size-3" aria-hidden="true" />
            {clock(seconds)}
          </Tag>
          <Tag tone={result.savedToMemory ? "ok" : "neutral"}>
            {result.savedToMemory ? <Check className="size-3" aria-hidden="true" /> : <CircleSlash className="size-3" aria-hidden="true" />}
            {t(!result.savedToMemory ? "mockNotSaved" : geniffy?.configured ? "mockSavedGeniffy" : "mockSavedLocal")}
          </Tag>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-foreground">{t("mockTopics")}</h3>
        <ul className="mt-2 grid gap-x-5 gap-y-2.5 sm:grid-cols-2" data-testid="mock-topics">
          {result.topicBreakdown.map((row) => (
            <li key={`${row.subjectId}-${row.topic}`} className="min-w-0">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="min-w-0 font-semibold text-foreground [overflow-wrap:anywhere]">
                  {pick(lang, row.topic, row.topicBn)}{" "}
                  <span className="font-medium text-muted-foreground">· {subjectName(bootstrap, row.subjectId, lang)}</span>
                </span>
                <span className="tnum shrink-0 font-mono font-semibold text-ink-2">
                  {row.correct}/{row.total}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full border border-border bg-paper-2">
                <div className={cn("h-full", row.pct >= 50 ? "bg-emerald" : "bg-amber-fill")} style={{ width: `${row.pct}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-sm font-bold text-foreground">{t("mockReview")}</h3>
        <ol className="mt-2 flex flex-col gap-2">
          {result.results.map((r, i) => (
            <li key={r.questionId}>
              <ReviewRow n={i + 1} r={r} />
            </li>
          ))}
        </ol>
      </div>

      <section data-testid="mock-plan" aria-label={t("mockPlan")} className="rounded-[12px] border border-teal-line bg-cobalt-tint/45 p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <CalendarCheck className="size-4 text-primary" aria-hidden="true" />
          {t("mockPlan")}
        </h3>
        <p className="mt-0.5 text-xs text-ink-2">{t(result.memoryEnabled ? "mockPlanFrom" : "mockPlanFromOff")}</p>
        <ol className="mt-3 flex flex-col gap-2.5">
          {result.revisionPlan.map((day) => (
            <li key={day.day} className="min-w-0 rounded-[10px] border border-border bg-white px-3.5 py-3">
              <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-bold text-primary">{t("mockDay").replace("{n}", lang === "bn" ? "০১২৩"[day.day]! : String(day.day))}</span>
                <strong className="font-semibold text-foreground">{pick(lang, day.titleEn, day.titleBn)}</strong>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[0.82rem] leading-snug text-ink-2 [overflow-wrap:anywhere]">
                {day.tasks.map((task) => (
                  <li key={task.en}>{pick(lang, task.en, task.bn)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** Wrong answers start open; right ones stay folded. */
function ReviewRow({ n, r }: { n: number; r: MiniMockItemResult }) {
  const { t, lang } = useApp();
  return (
    <details
      open={!r.correct || undefined}
      data-testid="mock-review"
      data-correct={r.correct}
      className={cn("group min-w-0 rounded-[10px] border bg-white", r.correct ? "border-border" : "border-amber-line")}
    >
      <summary className="flex cursor-pointer list-none items-start gap-2 rounded-[10px] px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span
          className={cn("mt-px grid size-5 shrink-0 place-items-center rounded-full", r.correct ? "bg-emerald-tint text-emerald" : "bg-amber-tint text-terra")}
        >
          {r.correct ? <Check className="size-3" aria-hidden="true" /> : <X className="size-3" aria-hidden="true" />}
          <span className="sr-only">{t(r.correct ? "mockRight" : "mockWrong")}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-semibold text-foreground [overflow-wrap:anywhere]" lang={lang === "bn" ? "bn" : undefined}>
            {n}. {pick(lang, r.promptEn, r.promptBn)}
          </span>
          {r.confidenceFlag && (
            <span className="mt-1 flex" data-testid="mock-flag" data-flag={r.confidenceFlag}>
              <Tag tone={r.confidenceFlag === "confident_blind_spot" ? "err" : "cobalt"}>
                {r.confidenceFlag === "confident_blind_spot" ? (
                  <TriangleAlert className="size-3" aria-hidden="true" />
                ) : (
                  <BookOpenCheck className="size-3" aria-hidden="true" />
                )}
                {t(r.confidenceFlag === "confident_blind_spot" ? "journeyBlindSpot" : "journeyFragile")}
              </Tag>
            </span>
          )}
        </span>
        <ChevronDown className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-border px-3 py-2.5 text-[0.82rem] leading-snug [overflow-wrap:anywhere]">
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          <div className="flex gap-1.5">
            <dt className="text-muted-foreground">{t("mockYours")}</dt>
            <dd className={cn("font-mono font-bold", r.correct ? "text-emerald" : "text-destructive")}>{r.studentAnswer}</dd>
          </div>
          {!r.correct && (
            <div className="flex gap-1.5">
              <dt className="text-muted-foreground">{t("mockCorrect")}</dt>
              <dd className="font-mono font-bold text-emerald">{r.canonicalAnswer}</dd>
            </div>
          )}
        </dl>
        <p className="mt-1.5 text-ink-2">{pick(lang, r.noteEn, r.noteBn)}</p>
      </div>
    </details>
  );
}
