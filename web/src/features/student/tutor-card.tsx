import { useGSAP } from "@gsap/react";
import NumberFlow from "@number-flow/react";
import gsap from "gsap";
import { CalendarDays, Check, CheckCircle2, ChevronDown, CircleSlash, Columns2, Diamond, Loader2, ShieldAlert, Square, TriangleAlert, Volume2, X } from "lucide-react";
import { topicName } from "@/lib/curriculum";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";

gsap.registerPlugin(useGSAP);
import { ErrorBanner, StudentQuote, Tag } from "@/components/bits";
import { fill } from "@/lib/humanize";
import { TextArea, TextInput } from "@/components/field-controls";
import { MasteryPips, RetiredTitle } from "@/components/mastery-pips";
import { MemoryText } from "@/components/memory-text";
import { Segmented } from "@/components/segmented";
import { Skeleton } from "@/components/skeleton";
import { VoiceMicButton, joinSpoken, stopVoiceInput } from "@/components/voice-mic-button";
import { Button } from "@/components/ui/button";
import { speak, stopSpeaking } from "@/lib/helpers";
import type { AttemptResult, ChipLang, Confidence, EvidenceCard as Evidence, TutorSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";
import { ConfidenceToggle, McqOptions, MemoryToggle } from "./practice-controls";

export interface Feedback {
  ok: boolean;
  /** the request itself failed: nothing was graded */
  failed?: boolean;
  submittedAnswer: string;
  text: string;
  notes: string[];
  confidenceFlag?: AttemptResult["confidenceFlag"];
  confidenceNote?: string | null;
  diagnosis?: AttemptResult["diagnosis"];
  masteryAction?: AttemptResult["masteryAction"];
  misconceptionState?: AttemptResult["misconceptionState"];
  misconceptionTitle?: string;
  remedy?: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function TutorCard({
  session,
  loading,
  loadError,
  onRetryOpen,
  answer,
  setAnswer,
  reasoning,
  setReasoning,
  confidence,
  setConfidence,
  onSubmit,
  submitting,
  feedback,
  onCompare,
}: {
  session: TutorSession | null;
  loading: boolean;
  loadError: string | null;
  onRetryOpen: () => void;
  answer: string;
  setAnswer: (v: string) => void;
  reasoning: string;
  setReasoning: (v: string) => void;
  confidence: Confidence | null;
  setConfidence: (v: Confidence | null) => void;
  onSubmit: () => void;
  submitting: boolean;
  feedback: Feedback | null;
  /** Opens the read-only memory OFF vs. ON comparison. */
  onCompare: () => void;
}) {
  const { t, lang, memoryEnabled, chipLang, setChipLang, bootstrap } = useApp();
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [reasoningError, setReasoningError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const q = session?.question;
  const activeChipLang: ChipLang = chipLang ?? lang;
  const chips = q?.reasoningChips?.[activeChipLang] ?? q?.reasoningChips?.en ?? [];
  const prompt = q ? (lang === "bn" ? q.promptBn : q.promptEn) : "";
  const off = !memoryEnabled;

  useEffect(() => {
    setAnswerError(null);
    setReasoningError(null);
    stopVoiceInput(); // words meant for the previous question
  }, [q?.id]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const toggleSpeech = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const ok = speak(`${session?.tutorGreeting ?? ""} ${prompt}`, lang, () => setSpeaking(false));
    if (ok) setSpeaking(true);
  };

  const targetDef = session?.targetedMisconceptionId ? bootstrap?.misconceptions[session.targetedMisconceptionId] : null;
  const targetTitle = targetDef ? (lang === "bn" ? targetDef.titleBn : targetDef.titleEn) : session?.targetedMisconceptionId;
  const target = !session
    ? t("vaultLoading")
    : !session.memoryEnabled
      ? t("compareGeneric")
      : targetTitle
        ? fill(t("reviewing"), { title: targetTitle })
        : t("compareAdaptive");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const hasAnswer = answer.trim().length > 0;
    const hasReasoning = reasoning.trim().length > 0;
    setAnswerError(hasAnswer ? null : t("errAnswerRequired"));
    setReasoningError(hasReasoning ? null : t("errReasoningRequired"));
    if (!hasAnswer || !hasReasoning) return;
    onSubmit();
  };

  return (
    <motion.section
      layout="position"
      aria-label={t("sheetLabel")}
      className={cn(
        // clip, not hidden: hidden would make this the scroll container and stop the submit row from sticking
        "relative mt-2 overflow-clip rounded-[14px] border transition-[background-color,box-shadow] duration-300",
        "bg-white",
        off ? "border-dashed border-line-2" : "border-border shadow-[var(--shadow-card)]"
      )}
    >
      {/* Toolbar: settings for the sheet, on parchment so the white page below holds only the exercise */}
      <div data-testid="sheet-toolbar" className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-paper-2 px-4 py-2 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-[6px] px-2.5 py-0.5 text-xs font-semibold [overflow-wrap:anywhere]",
              off
                ? "border border-line-2 bg-paper text-muted-foreground"
                : session?.evidenceCard
                  ? "border border-amber-line bg-amber-tint text-terra"
                  : "border border-teal-line bg-cobalt-tint text-cobalt-ink"
            )}
          >
            {target}
          </span>

        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MemoryToggle />
          <Button type="button" variant="ghost" size="xs" className="h-8 px-2.5 text-xs" disabled={!session} onClick={toggleSpeech}>
            {speaking ? <Square className="size-3 fill-current" aria-hidden="true" /> : <Volume2 className="size-3.5" aria-hidden="true" />}
            {speaking ? t("stopAloud") : t("readAloud")}
          </Button>
          <Button type="button" variant="outline" size="xs" className="h-8 bg-white px-2.5 text-xs" disabled={!session} onClick={onCompare}>
            <Columns2 className="size-3.5 text-primary" aria-hidden="true" />
            {t("compareBtn")}
          </Button>
        </div>
      </div>

      {/* Main Studio Body — compacted vertical rhythm so Submit Answer sits comfortably above the fold on 1366x768 */}
      <div className="p-4 sm:px-6 sm:py-4" data-testid="exam-sheet">
        <AnimatePresence initial={false}>
          {off && (
            <motion.p
              key="off-note"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="overflow-hidden"
            >
              <span className="mb-2.5 flex items-center gap-2 rounded-[10px] border border-dashed border-line-2 bg-paper px-3 py-1.5 text-xs font-semibold text-ink-2">
                <CircleSlash className="size-4 shrink-0 text-faint" aria-hidden="true" />
                {t("memoryOffNote")}
              </span>
            </motion.p>
          )}
        </AnimatePresence>

        {loadError && !session ? (
          <ErrorBanner message={loadError} onRetry={onRetryOpen} retryLabel={t("retryBtn")} className="my-2" />
        ) : !session && loading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-24 w-full rounded-[12px]" />
            <Skeleton className="h-11 w-full rounded-[10px]" />
          </div>
        ) : (
          <>
            {loadError && <ErrorBanner message={loadError} onRetry={onRetryOpen} retryLabel={t("retryBtn")} className="mb-2.5" />}

            {/* Collapsible "Why this problem?" Past-Mistake Badge */}
            <AnimatePresence initial={false}>
              {!off && session?.evidenceCard && <WhyThisProblemBadge key={session.evidenceCard.misconceptionId} card={session.evidenceCard} />}
            </AnimatePresence>

            {/* The problem, straight on the page */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {q?.examSourceBadge && (
                    <Tag tone="neutral" className="max-w-full truncate font-mono">
                      {q.examSourceBadge}
                    </Tag>
                  )}
                  <Tag tone="cobalt">{q ? topicName(bootstrap, q.topic, lang) : "…"}</Tag>
                </div>
                <span className="marginalia">{q?.questionFormat === "mcq" ? "MCQ" : t("currentProblem")}</span>
              </div>

              <h2 className="font-editorial tnum mt-1.5 text-[1.4rem] leading-[1.2] font-semibold tracking-[-0.02em] text-foreground [overflow-wrap:anywhere] sm:text-[1.68rem]">
                {prompt || "…"}
              </h2>

              <p
                className={cn("mt-2 border-t border-border pt-1.5 text-[0.86rem] leading-snug text-ink-2 transition-opacity", loading && "opacity-60")}
                aria-live="polite"
              >
                {session?.tutorGreeting ?? t("preparing")}
              </p>
            </div>

            {/* Clickable A / B / C / D options (MCQ) — the Your Answer field below stays in sync */}
            {q?.questionFormat === "mcq" && q.options && q.options.length > 0 && (
              <div className="mt-2.5">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">{t("mcqHint")}</p>
                <McqOptions
                  options={q.options}
                  answer={answer}
                  disabled={submitting}
                  onSelect={(v) => {
                    setAnswer(v);
                    if (answerError) setAnswerError(null);
                  }}
                />
              </div>
            )}

            {/* Structured Answer + Reasoning Form */}
            <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3">
              <div>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                  <label htmlFor="tutor-answer" className="shrink-0 text-xs font-semibold text-ink-2">
                    {t("answerLabel")}
                  </label>
                  <TextInput
                    id="tutor-answer"
                    errorId="tutor-answer-error"
                    hasError={Boolean(answerError)}
                    className="h-9 bg-white font-mono text-[0.95rem] font-bold sm:max-w-[360px]"
                    value={answer}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      if (answerError) setAnswerError(null);
                    }}
                    placeholder={q?.questionFormat === "mcq" ? t("answerPlaceholderMcq") : t("answerPlaceholder")}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={submitting}
                  />
                </div>
                {answerError && (
                  <p id="tutor-answer-error" role="alert" className="mt-1 text-xs font-semibold text-destructive">
                    {answerError}
                  </p>
                )}
              </div>

              {/* One writing tool: the text, ready-made lines, voice and how sure the student is */}
              <div>
                <label htmlFor="tutor-reasoning" className="mb-1.5 block text-xs font-semibold text-ink-2">
                  {t("reasoningLabel")}
                </label>
                <div
                  data-testid="reasoning-box"
                  className={cn(
                    "overflow-hidden rounded-[12px] border bg-white transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20",
                    reasoningError ? "border-destructive" : "border-line-2"
                  )}
                >
                  <TextArea
                    id="tutor-reasoning"
                    errorId="tutor-reasoning-error"
                    hasError={Boolean(reasoningError)}
                    rows={1}
                    className="notebook-paper block max-h-[126px] min-h-[42px] [field-sizing:content] rounded-none border-0 bg-transparent py-1.5 leading-7 focus:border-0 focus:bg-transparent focus:ring-0"
                    value={reasoning}
                    onChange={(e) => {
                      setReasoning(e.target.value);
                      if (reasoningError) setReasoningError(null);
                    }}
                    placeholder={t("reasoningPlaceholder")}
                    disabled={submitting}
                  />
                  <div data-testid="reasoning-footer" className="border-t border-border bg-paper px-2.5 py-2">
                    <div role="group" aria-label={t("chipsLabel")} className="flex flex-wrap gap-1.5">
                      {chips.map((c, i) => {
                        const selected = reasoning.trim() === c.trim();
                        return (
                          <motion.button
                            key={`${activeChipLang}-${c}`}
                            type="button"
                            initial={{ opacity: 0, y: 3 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.025, duration: 0.18, ease: EASE }}
                            whileTap={{ scale: 0.98 }}
                            disabled={submitting}
                            onClick={() => {
                              setReasoning(c);
                              if (reasoningError) setReasoningError(null);
                            }}
                            lang={activeChipLang === "bn" ? "bn" : undefined}
                            className={cn(
                              "min-h-7 max-w-full cursor-pointer rounded-full border px-2.5 py-0.5 text-left text-[0.76rem] transition-colors [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-ring",
                              selected
                                ? "border-primary bg-cobalt-tint font-semibold text-primary"
                                : "border-line-2 bg-white text-ink-2 hover:border-ink-2 hover:text-foreground"
                            )}
                          >
                            {c}
                          </motion.button>
                        );
                      })}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <VoiceMicButton
                          className="h-7 px-2.5"
                          langMode={activeChipLang}
                          disabled={submitting || !q}
                          onTranscript={(text) => {
                            setReasoning(joinSpoken(reasoning, text, 2000));
                            if (reasoningError) setReasoningError(null);
                          }}
                        />
                        <Segmented<ChipLang>
                          size="sm"
                          label={t("chipLangLabel")}
                          value={activeChipLang}
                          onChange={(v) => setChipLang(v)}
                          options={[
                            { value: "en", label: "EN" },
                            { value: "bn", label: "বাংলা", lang: "bn" },
                            { value: "banglish", label: "Banglish" },
                          ]}
                        />
                      </div>
                      <ConfidenceToggle compact value={confidence} onChange={setConfidence} disabled={submitting} />
                    </div>
                  </div>
                </div>
                {reasoningError && (
                  <p id="tutor-reasoning-error" role="alert" className="mt-1 text-xs font-semibold text-destructive">
                    {reasoningError}
                  </p>
                )}
              </div>

              {/* sticks to the bottom of the screen on desktop when a long question would push it out of view */}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:sticky lg:bottom-0 lg:z-20 lg:-mb-2 lg:bg-white lg:pb-2">
                <span className="text-xs font-medium text-muted-foreground">{memoryEnabled ? t("saveOn") : t("saveOff")}</span>
                <Button type="submit" className="h-10 w-full px-6 sm:w-auto" disabled={submitting || loading || !q}>
                  {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  {submitting ? t("saving") : memoryEnabled ? t("submit") : t("submitOff")}
                </Button>
              </div>
            </form>
          </>
        )}

        {/* High-Contrast Step-by-Step Feedback Card (GSAP choreographed per step) */}
        <AnimatePresence initial={false}>{feedback && <StepFeedbackCard key={feedback.text} feedback={feedback} />}</AnimatePresence>
      </div>
    </motion.section>
  );
}

/** What the self-rating revealed, right under the feedback header. */
function ConfidenceCallout({ feedback }: { feedback: Feedback }) {
  const { t } = useApp();
  if (!feedback.confidenceFlag) return null;
  const risky = feedback.confidenceFlag === "confident_blind_spot";
  return (
    <div
      data-testid="confidence-callout"
      data-flag={feedback.confidenceFlag}
      className={cn("border-b px-4 py-2 text-xs", risky ? "border-danger-line bg-danger-tint text-destructive" : "border-teal-line bg-cobalt-tint/55 text-cobalt-ink")}
    >
      <strong className="flex items-center gap-1.5">
        {risky ? <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" /> : <Diamond className="size-3.5 shrink-0" aria-hidden="true" />}
        {t(risky ? "blindSpotTitle" : "fragileTitle")}
      </strong>
      {feedback.confidenceNote && <p className="mt-0.5 leading-snug text-foreground">{feedback.confidenceNote}</p>}
    </div>
  );
}

function StepFeedbackCard({ feedback }: { feedback: Feedback }) {
  const { t } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-step-line]",
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.28, stagger: 0.08, ease: "power3.out", clearProps: "transform" }
        );
        gsap.fromTo(
          "[data-feedback-pill]",
          { scale: 0.94, opacity: 0.7 },
          { scale: 1, opacity: 1, duration: 0.28, ease: "back.out(1.4)", clearProps: "transform" }
        );
      });
    },
    { scope: containerRef, dependencies: [feedback.text] }
  );

  if (feedback.failed) return <ErrorBanner message={`${t("fbNotSent")}: ${feedback.text}`} className="mt-3" />;

  if (!feedback.ok) {
    return (
      <motion.div
        ref={containerRef}
        role="status"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.24, ease: EASE }}
        className="mt-3 overflow-hidden rounded-[12px] border border-amber-line bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-line/80 bg-amber-tint px-4 py-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-terra">
            <ShieldAlert className="size-4 text-amber" aria-hidden="true" />
            {t("fbSlip")}
          </span>
          {feedback.misconceptionTitle && (
            <span className="rounded-[6px] border border-amber-line bg-white px-2 py-0.5 text-[0.7rem] font-semibold text-terra">
              {feedback.misconceptionTitle}
            </span>
          )}
        </div>

        <ConfidenceCallout feedback={feedback} />

        <ol className="divide-y divide-border px-4 py-1">
          <li data-step-line className="flex flex-wrap items-center gap-2.5 py-2">
            <span className="font-mono text-[0.7rem] font-bold text-terra">01</span>
            <span className="text-xs font-semibold text-ink-2">{t("fbYourAnswer")}:</span>
            <span
              data-feedback-pill
              className="inline-flex items-center gap-1 rounded-[5px] border border-danger-line bg-danger-tint px-2 py-0.5 font-mono text-xs font-bold text-destructive line-through"
            >
              <X className="size-3" aria-hidden="true" />
              {feedback.submittedAnswer}
            </span>
          </li>

          <li data-step-line className="py-2">
            <div className="mb-1 flex items-center gap-2">
              <span className="font-mono text-[0.7rem] font-bold text-terra">02</span>
              <span className="text-xs font-semibold text-ink-2">{t("fbWhy")}:</span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{feedback.text}</p>
            {feedback.remedy && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-[8px] border border-teal-line bg-cobalt-tint px-3 py-1.5 text-xs font-semibold text-primary">
                <Check className="size-3.5 shrink-0" aria-hidden="true" />
                {feedback.remedy}
              </p>
            )}
          </li>

          {feedback.notes.length > 0 && (
            <li data-step-line className="flex flex-wrap gap-x-4 gap-y-1 py-2 text-xs text-muted-foreground">
              {feedback.notes.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </li>
          )}
        </ol>
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={containerRef}
      role="status"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.24, ease: EASE }}
      className="mt-3 overflow-hidden rounded-[12px] border border-emerald-line bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-line/70 bg-emerald-tint px-4 py-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {t(feedback.masteryAction === "retired_mastered" ? "fbRetired" : "fbCorrect")}
        </span>
        {feedback.misconceptionState && (
          <Tag tone="mastered" className="bg-white font-mono">
            <MasteryPips
              value={feedback.misconceptionState.streak}
              from={Math.max(0, feedback.misconceptionState.streak - 1)}
              total={feedback.misconceptionState.required}
            />
            {fill(t("fbStreak"), { n: `${feedback.misconceptionState.streak}/${feedback.misconceptionState.required}` })}
          </Tag>
        )}
      </div>

      <ConfidenceCallout feedback={feedback} />

      <div className="space-y-2 px-4 py-2.5">
        <div data-step-line className="flex flex-wrap items-center gap-2 text-xs">
          <span
            data-feedback-pill
            className="inline-flex items-center gap-1 rounded-[5px] border border-emerald-line bg-emerald-tint/60 px-2 py-0.5 font-mono font-bold text-emerald"
          >
            <Check className="size-3" aria-hidden="true" />
            {feedback.submittedAnswer}
          </span>
          {feedback.masteryAction === "retired_mastered" && feedback.misconceptionTitle && (
            <strong className="text-sm text-foreground" data-testid="retired-title">
              <RetiredTitle retired drawOnMount>
                {feedback.misconceptionTitle}
              </RetiredTitle>
            </strong>
          )}
        </div>
        <p data-step-line className="whitespace-pre-line text-sm font-medium leading-relaxed text-foreground">
          {feedback.text}
        </p>
        {feedback.notes.length > 0 && (
          <div data-step-line className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2 text-xs text-ink-2">
            {feedback.notes.map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

/**
 * Compact collapsible "Why this problem?" past-mistake badge.
 * Keeps the active question above the fold on 1366x768 while exposing past evidence in 1 click.
 */
function WhyThisProblemBadge({ card }: { card: Evidence }) {
  const { t, lang } = useApp();
  const [expanded, setExpanded] = useState(false);
  const bn = lang === "bn";

  return (
    <motion.aside
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.22, ease: EASE }}
      className="mb-5 overflow-hidden rounded-[10px] border border-amber-line bg-amber-tint"
      aria-label={t("evidenceTitle")}
    >
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-left transition-colors hover:bg-amber-line/30 active:scale-[0.995]"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-terra">
            <CalendarDays className="size-3.5 text-amber" aria-hidden="true" />
            {t("recallActive")}
          </span>
          <span className="text-xs font-semibold text-ink-2">
            {bn ? card.daysAgoText.bn : card.daysAgoText.en} · <span className="mistake-wash font-mono text-terra">“{card.lastAnswer}”</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="tnum font-mono text-xs font-bold text-foreground">
            <NumberFlow value={card.streak} />/{card.required}
          </span>
          <MasteryPips value={card.streak} total={card.required} />
          <ChevronDown className={cn("size-4 text-terra transition-transform duration-200", expanded && "rotate-180")} aria-hidden="true" />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="border-t border-amber-line/60 px-4 pt-3.5 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-editorial text-base font-semibold text-foreground">{bn ? card.titleBn : card.titleEn}</h4>
                <Tag tone="active">{bn ? card.topicBn : card.topic}</Tag>
              </div>

              <blockquote className="mt-3 flex flex-col gap-1.5 rounded-[9px] border border-amber-line/60 bg-white px-4 py-3 text-xs text-ink-2 [overflow-wrap:anywhere] sm:text-sm">
                {card.lastQuestionText && <span className="font-mono text-[0.72rem] text-muted-foreground">{card.lastQuestionText}</span>}
                <span>
                  {t("evidenceYouAnswered")}: <strong className="mistake-wash font-mono text-terra">“{card.lastAnswer}”</strong>
                </span>
                <span>
                  {t("evidenceYourReasoning")}: <StudentQuote text={card.lastReasoning} />
                </span>
              </blockquote>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="tnum font-mono text-[0.7rem]">
                  {t("evidenceFirstSeen")}: {card.firstSeenDate} · {t("wrongAttempts")}: {card.wrongCount}
                </span>
                {card.geniffySnippet && (
                  <span className="text-ink-2">
                    <b className="text-terra">{t("evidenceGeniffy")}: </b>
                    <MemoryText text={card.geniffySnippet} />
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
}
