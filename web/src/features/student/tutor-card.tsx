import NumberFlow from "@number-flow/react";
import { Brain, CalendarDays, CircleSlash, Volume2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { FormEvent } from "react";
import { BorderBeam } from "@/components/border-beam";
import { Tag } from "@/components/bits";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { speak } from "@/lib/helpers";
import type { ChipLang, EvidenceCard as Evidence, TutorSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export interface Feedback {
  ok: boolean;
  text: string;
  notes: string[];
}

const fieldClass =
  "w-full min-w-0 rounded-[9px] border border-line-2 bg-white px-3 text-[0.92rem] font-medium text-foreground transition-[border-color,box-shadow] duration-150 placeholder:text-faint hover:border-faint focus:border-primary focus:ring-[3px] focus:ring-primary/30 focus:outline-none";

export function TutorCard({
  session,
  loading,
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
  answer: string;
  setAnswer: (v: string) => void;
  reasoning: string;
  setReasoning: (v: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  feedback: Feedback | null;
}) {
  const { t, lang, memoryEnabled, setMemoryEnabled, chipLang, setChipLang } = useApp();
  const q = session?.question;
  const activeChipLang: ChipLang = chipLang ?? lang;
  const chips = q?.reasoningChips?.[activeChipLang] ?? q?.reasoningChips?.en ?? [];
  const prompt = q ? (lang === "bn" ? q.promptBn : q.promptEn) : "…";
  const off = !memoryEnabled;

  const target = !session
    ? "…"
    : !session.memoryEnabled
      ? "Generic Practice (memory off)"
      : session.targetedMisconceptionId
        ? `Targeted Follow-Up: ${session.targetedMisconceptionId}`
        : "Adaptive Practice";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <motion.section
      layout="position"
      aria-label="Tutor"
      className={cn(
        "relative mt-4 rounded-[14px] border p-5 transition-[background-color,border-color,box-shadow] duration-300 sm:p-6",
        off ? "border-dashed border-line-2 bg-card" : "bg-white shadow-[var(--shadow-card)]"
      )}
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold [overflow-wrap:anywhere]", off ? "bg-paper-2 text-muted-foreground" : "bg-cobalt-tint text-cobalt-ink")}>
            {target}
          </span>
          <Tag tone={off ? "neutral" : "ok"}>
            {off ? <CircleSlash className="size-3" aria-hidden="true" /> : <Brain className="size-3" aria-hidden="true" />}
            {off ? t("statelessBadge") : t("memoryBadge")}
          </Tag>
        </div>
        <div className="flex items-center gap-1.5">
          <label
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-full border py-1 pr-3 pl-1.5 text-[0.8rem] font-bold transition-colors duration-200",
              off ? "border-line-2 bg-white text-ink-2" : "border-emerald-line bg-emerald-tint text-emerald"
            )}
          >
            <Switch
              checked={memoryEnabled}
              onCheckedChange={setMemoryEnabled}
              aria-label="Use Geniffy memory"
              className="data-[state=checked]:bg-emerald"
            />
            {memoryEnabled ? t("memoryOn") : t("memoryOff")}
          </label>
          <Button variant="ghost" size="sm" onClick={() => speak(`${session?.tutorGreeting ?? ""} ${prompt}`, lang)}>
            <Volume2 aria-hidden="true" />
            {t("readAloud")}
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {off && (
          <motion.p
            key="off-note"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <span className="mb-3.5 flex items-center gap-2.5 rounded-[10px] border border-dashed border-line-2 bg-paper px-3 py-2.5 text-sm font-semibold text-ink-2">
              <CircleSlash className="size-4 shrink-0 text-faint" aria-hidden="true" />
              {t("memoryOffNote")}
            </span>
          </motion.p>
        )}
      </AnimatePresence>

      <p className={cn("max-w-[70ch] whitespace-pre-line text-base leading-relaxed", loading && "opacity-60")} aria-live="polite">
        {session?.tutorGreeting ?? "Loading session briefing…"}
      </p>

      <AnimatePresence mode="wait">
        {!off && session?.evidenceCard && <EvidenceCallout key={session.evidenceCard.misconceptionId} card={session.evidenceCard} />}
      </AnimatePresence>

      <div className={cn("my-4 rounded-r-[10px] border-l-[3px] bg-paper px-4 py-3.5", off ? "border-line-2" : "border-primary")}>
        <div className="flex items-center justify-between gap-2 text-xs">
          <Tag tone="cobalt">{q?.topic ?? "…"}</Tag>
          <span className="font-mono text-muted-foreground">{q?.id}</span>
        </div>
        <h3 className="tnum mt-2 text-[1.2rem] leading-snug font-bold tracking-[-0.015em] [overflow-wrap:anywhere] sm:text-[1.35rem]">{prompt}</h3>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink-2">
          {t("answerLabel")}
          <input
            className={cn(fieldClass, "h-10 font-mono text-[1.02rem]")}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="e.g. 2/5 or 5/6"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink-2">
          {t("reasoningLabel")}
          <textarea
            className={cn(fieldClass, "min-h-[64px] resize-y py-2 leading-normal")}
            rows={2}
            value={reasoning}
            onChange={(e) => setReasoning(e.target.value)}
            placeholder="e.g. I added the numerators 1+1=2 and added the denominators 2+3=5"
            required
          />
        </label>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">{t("chipsLabel")}</span>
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
          <div className="flex flex-wrap gap-1.5">
            {chips.map((c, i) => (
              <motion.button
                key={`${activeChipLang}-${c}`}
                type="button"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, duration: 0.2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setReasoning(c)}
                lang={activeChipLang === "bn" ? "bn" : undefined}
                className="max-w-full cursor-pointer rounded-full border border-line-2 bg-white px-3 py-1 text-left text-[0.8rem] text-ink-2 transition-colors hover:border-ink-2 hover:text-foreground [overflow-wrap:anywhere]"
              >
                {c}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3.5 gap-y-2.5">
          <span className="text-sm text-muted-foreground">{memoryEnabled ? t("saveOn") : t("saveOff")}</span>
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting || !q}>
            {submitting ? t("saving") : memoryEnabled ? t("submit") : t("submitOff")}
          </Button>
        </div>
      </form>

      <AnimatePresence>
        {feedback && (
          <motion.div
            key={feedback.text}
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "mt-4 flex flex-col gap-1 rounded-[10px] px-4 py-3.5 text-[0.92rem] leading-relaxed [overflow-wrap:anywhere]",
              feedback.ok ? "bg-emerald-tint shadow-[inset_3px_0_0_var(--emerald)]" : "bg-terra-tint shadow-[inset_3px_0_0_var(--terra)]"
            )}
          >
            <span className="whitespace-pre-line">{feedback.text}</span>
            {feedback.notes.map((n) => (
              <span key={n} className="text-sm text-muted-foreground">
                {n}
              </span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

function EvidenceCallout({ card }: { card: Evidence }) {
  const { t, lang } = useApp();
  const bn = lang === "bn";
  return (
    <motion.aside
      initial={{ opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      className="relative my-4 flex flex-col gap-2 overflow-hidden rounded-[12px] border border-terra-line bg-white px-4 py-4 shadow-[inset_4px_0_0_var(--terra)] sm:px-5"
      aria-label={t("evidenceTitle")}
    >
      <BorderBeam />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow text-terra">{t("evidenceTitle")}</span>
        <Tag tone="active">{bn ? card.topicBn : card.topic}</Tag>
      </div>
      <h4 className="text-[1.06rem] font-bold tracking-[-0.01em]">{bn ? card.titleBn : card.titleEn}</h4>
      <span className="tnum inline-flex items-center gap-1.5 self-start rounded-md bg-paper px-2 py-0.5 text-sm font-semibold text-ink-2">
        <CalendarDays className="size-3.5 text-terra" aria-hidden="true" />
        {t("evidenceFirstSeen")}: {card.firstSeenDate} · {bn ? card.daysAgoText.bn : card.daysAgoText.en}
      </span>
      <blockquote className="relative my-0.5 flex flex-col gap-0.5 rounded-lg bg-paper py-2.5 pr-3.5 pl-8 text-[0.92rem] text-ink-2 [overflow-wrap:anywhere]">
        <span aria-hidden="true" className="absolute top-1 left-2.5 font-serif text-[2rem] leading-none text-terra">
          “
        </span>
        {card.lastQuestionText && <span className="text-sm text-muted-foreground">{card.lastQuestionText}</span>}
        <span>
          {t("evidenceYouAnswered")}: “{card.lastAnswer}”
        </span>
        <span>
          {t("evidenceYourReasoning")}: “{card.lastReasoning}”
        </span>
      </blockquote>
      <div className="flex items-center gap-2.5 text-sm font-semibold">
        <span className="tnum">
          {t("evidenceStreak")}: <NumberFlow value={card.streak} />/{card.required}
        </span>
        <span className="inline-flex gap-1.5" aria-hidden="true">
          {Array.from({ length: card.required }, (_, i) => (
            <motion.span
              key={i}
              className="size-3 rounded-full border-2 border-emerald"
              initial={false}
              animate={{ backgroundColor: i < card.streak ? "var(--emerald)" : "rgba(0,0,0,0)", scale: i < card.streak ? [1, 1.3, 1] : 1 }}
              transition={{ duration: 0.45 }}
            />
          ))}
        </span>
      </div>
      {card.geniffySnippet && (
        <p className="border-t pt-2 text-sm text-muted-foreground">
          <b className="text-amber">{t("evidenceGeniffy")} · </b>
          {card.geniffySnippet}
        </p>
      )}
    </motion.aside>
  );
}
