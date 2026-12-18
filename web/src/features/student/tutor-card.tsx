import { useGSAP } from "@gsap/react";
import NumberFlow from "@number-flow/react";
import gsap from "gsap";
import { Brain, CalendarDays, Check, CheckCircle2, ChevronDown, CircleSlash, Loader2, ShieldAlert, Square, Volume2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";

gsap.registerPlugin(useGSAP);
import { ErrorBanner, Tag } from "@/components/bits";
import { Field, TextArea, TextInput } from "@/components/field-controls";
import { Segmented } from "@/components/segmented";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { speak, stopSpeaking } from "@/lib/helpers";
import type { AttemptResult, ChipLang, EvidenceCard as Evidence, QuestionOption, TutorSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export interface Feedback {
  ok: boolean;
  submittedAnswer: string;
  text: string;
  notes: string[];
  diagnosis?: AttemptResult["diagnosis"];
  masteryAction?: AttemptResult["masteryAction"];
  misconceptionState?: AttemptResult["misconceptionState"];
  misconceptionTitle?: string;
  remedy?: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** Is this option the current answer? (its value, or its letter as typed / filled by the demo stepper) */
function optionSelected(opt: QuestionOption, answer: string): boolean {
  const a = answer
    .trim()
    .toLowerCase()
    .replace(/^option\s*/, "")
    .replace(/^[([]\s*([a-d])\s*[)\]]$/, "$1")
    .replace(/^([a-d])[).]$/, "$1");
  if (!a) return false;
  return a === opt.value.trim().toLowerCase() || a === opt.label.toLowerCase();
}

export function TutorCard({
  session,
  loading,
  loadError,
  onRetryOpen,
  answer,
  setAnswer,
  reasoning,
  setReasoning,
  onSubmit,
  submitting,
  feedback,
}: {
  session: TutorSession | null;
  loading: boolean;
  loadError: string | null;
  onRetryOpen: () => void;
  answer: string;
  setAnswer: (v: string) => void;
  reasoning: string;
  setReasoning: (v: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  feedback: Feedback | null;
}) {
  const { t, lang, memoryEnabled, setMemoryEnabled, chipLang, setChipLang, bootstrap } = useApp();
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
    ? "Loading…"
    : !session.memoryEnabled
      ? "Generic Practice"
      : targetTitle
        ? `Reviewing: ${targetTitle}`
        : "Adaptive Practice";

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
      aria-label="Active practice problem workspace"
      className={cn(
        "relative mt-2 overflow-hidden rounded-[14px] border transition-[background-color,box-shadow] duration-300",
        off
          ? "border-dashed border-line-2 bg-paper-2/65"
          : "border-border bg-white shadow-[var(--shadow-card)]"
      )}
    >
      {/* Top Workspace Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/70 px-4 py-2 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-[6px] px-2.5 py-0.5 text-xs font-semibold [overflow-wrap:anywhere]",
              off
                ? "bg-paper-2 text-muted-foreground"
                : session?.evidenceCard
                  ? "border border-amber-line bg-amber-tint text-terra"
                  : "border border-teal-line bg-cobalt-tint text-cobalt-ink"
            )}
          >
            {target}
          </span>
          <Tag tone={off ? "neutral" : "ok"}>
            {off ? <CircleSlash className="size-3" aria-hidden="true" /> : <Brain className="size-3" aria-hidden="true" />}
            {off ? t("statelessBadge") : t("memoryBadge")}
          </Tag>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className={cn(
              "flex h-8 cursor-pointer items-center gap-2 rounded-[7px] border py-0.5 pr-2.5 pl-1.5 text-xs font-semibold transition-colors active:scale-[0.98]",
              off ? "border-border bg-white text-ink-2" : "border-teal-line bg-cobalt-tint/65 text-primary"
            )}
          >
            <Switch
              checked={memoryEnabled}
              onCheckedChange={setMemoryEnabled}
              aria-label="Use adaptive memory"
              className="data-[state=checked]:bg-primary"
            />
            {memoryEnabled ? t("memoryOn") : t("memoryOff")}
          </label>
          <Button type="button" variant="ghost" size="xs" className="h-8 px-2.5 text-xs" disabled={!session} onClick={toggleSpeech}>
            {speaking ? <Square className="size-3 fill-current" aria-hidden="true" /> : <Volume2 className="size-3.5" aria-hidden="true" />}
            {speaking ? t("stopAloud") : t("readAloud")}
          </Button>
        </div>
      </div>

      {/* Main Studio Body — compacted vertical rhythm so Submit Answer sits comfortably above the fold on 1366x768 */}
      <div className="p-4 sm:px-5 sm:py-3.5">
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

            {/* Bright White Focal Math Problem Stage (no raw dev question IDs!) */}
            <div className="rounded-[12px] border border-border bg-background/60 px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {q?.examSourceBadge && (
                    <Tag tone="neutral" className="max-w-full truncate font-mono">
                      {q.examSourceBadge}
                    </Tag>
                  )}
                  <Tag tone="cobalt">{q?.topic ?? "…"}</Tag>
                </div>
                <span className="marginalia">{q?.questionFormat === "mcq" ? "MCQ" : "CURRENT PROBLEM"}</span>
              </div>

              <h2 className="font-editorial tnum mt-1.5 text-[1.4rem] leading-[1.2] font-semibold tracking-[-0.02em] text-foreground [overflow-wrap:anywhere] sm:text-[1.68rem]">
                {prompt || "…"}
              </h2>

              <p
                className={cn("mt-2 border-t border-border pt-1.5 text-[0.86rem] leading-snug text-ink-2 transition-opacity", loading && "opacity-60")}
                aria-live="polite"
              >
                {session?.tutorGreeting ?? "Preparing personalized problem…"}
              </p>
            </div>

            {/* Clickable A / B / C / D options (MCQ) — the Your Answer field below stays in sync */}
            {q?.questionFormat === "mcq" && q.options && q.options.length > 0 && (
              <div className="mt-2.5">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">{t("mcqHint")}</p>
                <div role="radiogroup" aria-label="Answer options" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const on = optionSelected(opt, answer);
                    const text = lang === "bn" ? opt.textBn : opt.textEn;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        data-option={opt.label}
                        disabled={submitting}
                        onClick={() => {
                          setAnswer(opt.value);
                          if (answerError) setAnswerError(null);
                        }}
                        className={cn(
                          "flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-[10px] border px-3 py-2 text-left text-sm transition-[border-color,background-color,box-shadow] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60",
                          on
                            ? "border-primary bg-cobalt-tint text-cobalt-ink shadow-[0_0_0_1px_var(--primary)]"
                            : "border-border bg-white text-foreground hover:border-ink-2/60"
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-6 shrink-0 place-items-center rounded-full border font-mono text-xs font-bold",
                            on ? "border-primary bg-primary text-white" : "border-line-2 bg-paper text-ink-2"
                          )}
                        >
                          {opt.label}
                        </span>
                        <span className="min-w-0 pt-0.5 leading-snug [overflow-wrap:anywhere]" lang={lang === "bn" ? "bn" : undefined}>
                          {text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Structured Answer + Reasoning Form */}
            <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-2.5">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.45fr)]">
                <Field id="tutor-answer" label={t("answerLabel")} error={answerError}>
                  <TextInput
                    id="tutor-answer"
                    errorId="tutor-answer-error"
                    hasError={Boolean(answerError)}
                    className="h-9 bg-white font-mono text-[0.95rem] font-bold"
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
                </Field>

                <Field id="tutor-reasoning" label={t("reasoningLabel")} error={reasoningError}>
                  <TextArea
                    id="tutor-reasoning"
                    errorId="tutor-reasoning-error"
                    hasError={Boolean(reasoningError)}
                    rows={1}
                    className="min-h-[36px] bg-white py-1.5"
                    value={reasoning}
                    onChange={(e) => {
                      setReasoning(e.target.value);
                      if (reasoningError) setReasoningError(null);
                    }}
                    placeholder={t("reasoningPlaceholder")}
                    disabled={submitting}
                  />
                </Field>
              </div>

              <div className="rounded-[10px] border border-border bg-paper-2/60 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-2">{t("chipsLabel")}</span>
                  <Segmented<ChipLang>
                    size="sm"
                    label="Reasoning chip language"
                    value={activeChipLang}
                    onChange={(v) => setChipLang(v)}
                    options={[
                      { value: "en", label: "EN" },
                      { value: "bn", label: "বাংলা", lang: "bn" },
                      { value: "banglish", label: "Banglish" },
                    ]}
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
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
                        onClick={() => {
                          setReasoning(c);
                          if (reasoningError) setReasoningError(null);
                        }}
                        lang={activeChipLang === "bn" ? "bn" : undefined}
                        className={cn(
                          "min-h-7 max-w-full cursor-pointer rounded-full border px-2.5 py-0.5 text-left text-[0.76rem] transition-colors [overflow-wrap:anywhere]",
                          selected
                            ? "border-primary bg-cobalt-tint font-semibold text-cobalt-ink"
                            : "border-line-2 bg-white text-ink-2 hover:border-ink-2 hover:text-foreground"
                        )}
                      >
                        {c}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-0.5">
                <span className="text-xs font-medium text-muted-foreground">{memoryEnabled ? t("saveOn") : t("saveOff")}</span>
                <Button type="submit" className="h-9 w-full px-5 sm:w-auto" disabled={submitting || loading || !q}>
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

function StepFeedbackCard({ feedback }: { feedback: Feedback }) {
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
            Concept Slip Caught · Step-by-Step Feedback
          </span>
          {feedback.misconceptionTitle && (
            <span className="rounded-[6px] border border-amber-line bg-white px-2 py-0.5 text-[0.7rem] font-semibold text-terra">
              {feedback.misconceptionTitle}
            </span>
          )}
        </div>

        <ol className="divide-y divide-border px-4 py-1">
          <li data-step-line className="flex flex-wrap items-center gap-2.5 py-2">
            <span className="font-mono text-[0.7rem] font-bold text-terra">01</span>
            <span className="text-xs font-semibold text-ink-2">Your Answer:</span>
            <span
              data-feedback-pill
              className="inline-flex items-center gap-1 rounded-[5px] border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 font-mono text-xs font-bold text-destructive line-through"
            >
              <X className="size-3" aria-hidden="true" />
              {feedback.submittedAnswer}
            </span>
          </li>

          <li data-step-line className="py-2">
            <div className="mb-1 flex items-center gap-2">
              <span className="font-mono text-[0.7rem] font-bold text-terra">02</span>
              <span className="text-xs font-semibold text-ink-2">Why that happened &amp; Next Hint:</span>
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
      className="mt-3 overflow-hidden rounded-[12px] border border-teal-line bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-line/70 bg-cobalt-tint px-4 py-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-primary">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          {feedback.masteryAction === "retired_mastered" ? "2/2 Mastery Achieved · Mistake Retired" : "Correct Solution"}
        </span>
        {feedback.misconceptionState && (
          <Tag tone="mastered" className="font-mono">
            Streak {feedback.misconceptionState.streak}/{feedback.misconceptionState.required}
          </Tag>
        )}
      </div>

      <div className="space-y-2 px-4 py-2.5">
        <div data-step-line className="flex flex-wrap items-center gap-2 text-xs">
          <span
            data-feedback-pill
            className="inline-flex items-center gap-1 rounded-[5px] border border-teal-line bg-cobalt-tint/60 px-2 py-0.5 font-mono font-bold text-primary"
          >
            <Check className="size-3" aria-hidden="true" />
            {feedback.submittedAnswer}
          </span>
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
      className="mb-2.5 overflow-hidden rounded-[10px] border border-amber-line bg-amber-tint"
      aria-label={t("evidenceTitle")}
    >
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-left transition-colors hover:bg-[#FCEECF] active:scale-[0.995]"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-terra">
            <CalendarDays className="size-3.5 text-amber" aria-hidden="true" />
            {bn ? "মেমরি রিকল সক্রিয়" : "Memory Recall Active"}
          </span>
          <span className="text-xs font-semibold text-ink-2">
            {bn ? card.daysAgoText.bn : card.daysAgoText.en} · <span className="font-mono text-terra">“{card.lastAnswer}”</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="tnum font-mono text-xs font-bold text-foreground">
            <NumberFlow value={card.streak} />/{card.required}
          </span>
          <span className="inline-flex gap-1" aria-hidden="true">
            {Array.from({ length: card.required }, (_, i) => (
              <motion.span
                key={i}
                className="size-2.5 rounded-full border-[1.5px] border-primary"
                initial={false}
                animate={{
                  backgroundColor: i < card.streak ? "var(--primary)" : "rgba(0,0,0,0)",
                  scale: i < card.streak ? [1, 1.25, 1] : 1,
                }}
                transition={{ duration: 0.35 }}
              />
            ))}
          </span>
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
            <div className="border-t border-amber-line/60 px-3.5 pt-2.5 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-editorial text-base font-semibold text-foreground">{bn ? card.titleBn : card.titleEn}</h4>
                <Tag tone="active">{bn ? card.topicBn : card.topic}</Tag>
              </div>

              <blockquote className="mt-2 flex flex-col gap-0.5 rounded-[9px] border border-amber-line/60 bg-white px-3 py-2 text-xs text-ink-2 [overflow-wrap:anywhere] sm:text-sm">
                {card.lastQuestionText && <span className="font-mono text-[0.72rem] text-muted-foreground">{card.lastQuestionText}</span>}
                <span>
                  {t("evidenceYouAnswered")}: <strong className="font-mono text-terra">“{card.lastAnswer}”</strong>
                </span>
                <span>
                  {t("evidenceYourReasoning")}: “{card.lastReasoning}”
                </span>
              </blockquote>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="tnum font-mono text-[0.7rem]">
                  {t("evidenceFirstSeen")}: {card.firstSeenDate} · Wrong attempts: {card.wrongCount}
                </span>
                {card.geniffySnippet && (
                  <span className="text-ink-2">
                    <b className="text-terra">{t("evidenceGeniffy")}: </b>
                    {card.geniffySnippet}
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
