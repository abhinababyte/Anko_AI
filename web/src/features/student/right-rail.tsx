import NumberFlow from "@number-flow/react";
import { ArrowRight, Check, Compass, Database, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Empty, ItemCard, StudentQuote, Tag } from "@/components/bits";
import { MasteryPips, RetiredTitle } from "@/components/mastery-pips";
import { RetentionMeter } from "@/components/retention-meter";
import { TiltCard } from "@/components/tilt-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/skeleton";
import { api } from "@/lib/api";
import { fill, trapTitle } from "@/lib/humanize";
import type { I18nKey } from "@/lib/i18n";
import type { MemoryStatus, StoreAttempt, StudentState, UiStudent } from "@/lib/types";
import { topicName } from "@/lib/curriculum";
import { localDigits } from "@/lib/helpers";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const ACTIVE = new Set<MemoryStatus>(["pending_write", "reading", "correction_pending"]);
const PIPELINE: MemoryStatus[] = ["pending_write", "reading", "learned", "correction_pending", "corrected"];
const LABEL: Record<MemoryStatus, I18nKey> = {
  pending_write: "railStageSaving",
  reading: "railStageIndexing",
  learned: "railStageSaved",
  correction_pending: "railStageRetiring",
  corrected: "railStageMastered",
  failed: "railStageRetry",
};

/**
 * Compact live "Active Mistake Memory" drawer on the Student Studio right rail.
 */
export function ActiveMemoryDrawer({
  studentId,
  studentName,
  student,
  loading,
  refreshKey,
  onOpenVault,
  onOpenTour,
  onStart,
  onForget,
  forgetting,
}: {
  studentId: string;
  studentName: string;
  student: UiStudent | null;
  /** nothing is known yet: show placeholders, never "0 active" */
  loading: boolean;
  refreshKey: number;
  onOpenVault: () => void;
  onOpenTour: () => void;
  onStart: () => void;
  onForget: () => Promise<void>;
  forgetting: boolean;
}) {
  const { t, lang, bootstrap } = useApp();
  const [subTab, setSubTab] = useState<"mistakes" | "pipeline" | "attempts">("mistakes");
  const misconceptions = student?.misconceptions ?? [];
  const active = misconceptions.filter((m) => m.status === "active");
  const mastered = misconceptions.filter((m) => m.status === "mastered");
  const attempts = student?.recentAttempts ?? [];

  return (
    <aside aria-label={t("railLabel")} className="lg:sticky lg:top-20">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
        <span className="marginalia">{t("railEyebrow")}</span>
        <span className="tnum font-mono text-[0.68rem] font-semibold text-muted-foreground">{t("railRule")}</span>
      </div>

      <div className="flex flex-col overflow-hidden rounded-[14px] border border-border bg-white shadow-[var(--shadow-card)]">
        {/* Drawer Header */}
        <div className="border-b border-border bg-background/70 px-4 pt-3.5 pb-3">
          <h3 className="font-editorial text-[1.08rem] font-semibold tracking-[-0.015em] text-foreground">{t("misconceptionTracker")}</h3>
          <div className="mt-1 flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1">
            {student ? (
              <>
                <p className="text-xs text-muted-foreground">{fill(t("railPrivate"), { name: studentName })}</p>
                <span className="inline-flex gap-1" data-testid="rail-counts">
                  <Tag tone={active.length > 0 ? "active" : "neutral"}>
                    <TickingCount text={t("railActive")} value={active.length} />
                  </Tag>
                  <Tag tone={mastered.length > 0 ? "mastered" : "neutral"}>
                    <TickingCount text={t("railMastered")} value={mastered.length} />
                  </Tag>
                </span>
              </>
            ) : (
              loading && <Skeleton className="h-4 w-40" />
            )}
          </div>

          {/* Sub-View Switcher inside a recessed track */}
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-[8px] border border-border bg-paper-2 p-0.5" role="tablist">
            {(
              [
                { id: "mistakes", label: student ? `${t("railTabTraps")} (${misconceptions.length})` : t("railTabTraps") },
                { id: "pipeline", label: t("railTabActivity") },
                { id: "attempts", label: student ? `${t("railTabHistory")} (${attempts.length})` : t("railTabHistory") },
              ] as const
            ).map((item) => {
              const active = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(item.id)}
                  className={cn(
                    "relative cursor-pointer rounded-[6px] px-2 py-1.5 text-xs font-semibold transition-colors active:scale-[0.98]",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="drawer-tab-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 33 }}
                      className="absolute inset-0 rounded-[6px] bg-white shadow-[0_1px_2px_rgb(18_26_43/0.08)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Drawer Body */}
        <div className="max-h-[410px] overflow-auto overscroll-contain p-3.5">
          {!student && loading && subTab !== "pipeline" && (
            <div className="flex flex-col gap-2.5" role="status" aria-label={t("railLoading")} data-testid="rail-skeleton">
              <Skeleton className="h-24 w-full rounded-[12px]" />
              <Skeleton className="h-24 w-full rounded-[12px]" />
            </div>
          )}
          {student && subTab === "mistakes" && (
            <motion.div
              key="mistakes"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-2.5"
            >
              {misconceptions.length === 0 ? (
                <FreshStart fresh={attempts.length === 0} onStart={onStart} onOpenTour={onOpenTour} />
              ) : (
                [...active, ...mastered].map((m, i, all) => {
                  const def = bootstrap?.misconceptions[m.misconceptionId];
                  const mastered = m.status === "mastered";
                  const target = def?.masteryTarget || 2;
                  const streak = mastered ? target : m.streak;
                  // the two groups add up to the number on the tab
                  const startsGroup = i === 0 || all[i - 1]!.status !== m.status;
                  return (
                    <Fragment key={m.misconceptionId}>
                      {startsGroup && (
                        <h4 className={cn("text-[0.7rem] font-bold", i > 0 && "mt-1", mastered ? "text-emerald" : "text-terra")}>
                          {t(mastered ? "railGroupMastered" : "railGroupActive")} ({all.filter((x) => x.status === m.status).length})
                        </h4>
                      )}
                      <TiltCard maxTilt={2.5} scale={1.008} className="rounded-[12px]">
                        <ItemCard accent={mastered ? "emerald" : "amber"} dashed={mastered}>
                          <div className="flex items-start justify-between gap-2">
                            <strong className="min-w-0 text-sm text-foreground">
                              <RetiredTitle retired={mastered}>{trapTitle(m.misconceptionId, bootstrap, lang)}</RetiredTitle>
                            </strong>
                            <Tag tone={mastered ? "mastered" : "active"}>
                              <MasteryPips value={streak} total={target} className="gap-0.5" />
                              {mastered ? (
                                t("railGroupMastered")
                              ) : (
                                <span>
                                  <NumberFlow value={m.streak} />/{target}
                                </span>
                              )}
                            </Tag>
                          </div>
                          <span className="tnum font-mono text-[0.7rem] text-muted-foreground">
                            {mastered
                              ? fill(t("railMasteredOn"), { date: m.masteredDate || m.lastUpdatedDate })
                              : fill(t("railSeen"), { date: m.firstSeenDate, n: m.wrongCount })}
                          </span>
                          {m.retention && <RetentionMeter retention={m.retention} />}
                          {m.lastReasoning && <StudentQuote text={m.lastReasoning} mistake={!mastered} className="text-xs text-ink-2" />}
                          {(m.confidentBlindSpots > 0 || m.fragileSolves > 0) && (
                            <div className="flex flex-wrap gap-1" data-testid="confidence-chips">
                              {m.confidentBlindSpots > 0 && <Tag tone="err">{t("blindSpotChip")}</Tag>}
                              {m.fragileSolves > 0 && <Tag tone="cobalt">{t("fragileChip")}</Tag>}
                            </div>
                          )}
                        </ItemCard>
                      </TiltCard>
                    </Fragment>
                  );
                })
              )}
            </motion.div>
          )}

          {subTab === "pipeline" && (
            <motion.div
              key="pipeline"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              <PipelineLedgerBody studentId={studentId} refreshKey={refreshKey} />
            </motion.div>
          )}

          {student && subTab === "attempts" && (
            <motion.div
              key="attempts"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-2"
            >
              {attempts.length === 0 && <Empty>{t("noAttempts")}</Empty>}
              {attempts.map((a) => (
                <ItemCard key={a.id} accent={a.correct ? "emerald" : "amber"}>
                  <div className="flex items-start justify-between gap-2">
                    <strong className="tnum font-mono min-w-0 text-xs text-foreground">
                      {a.date} · {topicName(bootstrap, a.topic, lang)}
                    </strong>
                    <Tag tone={a.correct ? "mastered" : "active"}>
                      {a.correct ? <Check className="size-3" aria-hidden="true" /> : <X className="size-3" aria-hidden="true" />}
                      {t(a.correct ? "railSolved" : "railMistake")}
                    </Tag>
                  </div>
                  <span className="text-xs text-foreground">
                    {a.questionText} → <strong className="font-mono">“{a.studentAnswer}”</strong>
                  </span>
                  <StudentQuote text={a.reasoning} mistake={!a.correct} className="text-xs text-muted-foreground" />
                </ItemCard>
              ))}
            </motion.div>
          )}
        </div>

        {/* Subtle Privacy & Forget Me Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/70 px-4 py-2.5">
          <Button type="button" variant="outline" size="sm" className="h-8 bg-white px-2.5 text-xs" onClick={onOpenVault}>
            <Database className="size-3.5 text-primary" aria-hidden="true" />
            {t("railInspect")}
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                disabled={forgetting}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-danger-tint hover:text-destructive active:scale-[0.98] disabled:opacity-50"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                {t("forgetMeBtn")}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{fill(t("railEraseTitle"), { name: studentName })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {fill(t("railEraseBody"), { name: studentName })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("railEraseKeep")}</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void onForget()}>
                  {t("railEraseConfirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </aside>
  );
}

/** A count inside a translated phrase ("{n} active") that rolls to its new value. */
function TickingCount({ text, value }: { text: string; value: number }) {
  const [before, after] = text.split("{n}");
  return (
    <span>
      {before}
      <NumberFlow value={value} />
      {after}
    </span>
  );
}

const LOOP = [
  { title: "freshSolve", desc: "freshSolveDesc" },
  { title: "freshSave", desc: "freshSaveDesc" },
  { title: "freshRecall", desc: "freshRecallDesc" },
  { title: "freshRetire", desc: "freshRetireDesc" },
] as const satisfies ReadonlyArray<{ title: I18nKey; desc: I18nKey }>;

/** No traps yet: the loop this rail will follow, and where to begin. `fresh` = no attempts at all. */
function FreshStart({ fresh, onStart, onOpenTour }: { fresh: boolean; onStart: () => void; onOpenTour: () => void }) {
  const { t, lang } = useApp();
  return (
    <section data-testid="fresh-start" aria-labelledby="fresh-start-title">
      <h4 id="fresh-start-title" className="font-editorial text-lg leading-tight font-semibold text-foreground">
        {t(fresh ? "freshTitle" : "freshClearTitle")}
      </h4>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t(fresh ? "freshIntro" : "freshClearIntro")}</p>
      <ol className="mt-3">
        {LOOP.map((s, i) => {
          const here = fresh && i === 0;
          return (
            <li
              key={s.title}
              aria-current={here ? "step" : undefined}
              className="relative pb-2.5 pl-8 before:absolute before:top-6 before:bottom-0 before:left-[11px] before:w-px before:bg-line-2 last:pb-0 last:before:hidden"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "tnum absolute top-0 left-0 grid size-[23px] place-items-center rounded-full border font-mono text-[0.68rem] font-bold",
                  here ? "border-primary bg-primary text-white" : i === 3 ? "border-emerald-line bg-emerald-tint text-emerald" : "border-line-2 bg-white text-ink-2"
                )}
              >
                {localDigits(i + 1, lang)}
              </span>
              <div className="flex min-h-[23px] flex-wrap items-center gap-x-2 text-[0.82rem] font-bold text-foreground">
                {t(s.title)}
                {here && <span className="text-[0.7rem] font-semibold text-primary">{t("freshHere")}</span>}
              </div>
              <p className="text-xs leading-snug text-muted-foreground">{t(s.desc)}</p>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-3">
        <Button type="button" size="sm" className="h-8 px-3 text-xs" onClick={onStart}>
          {t("freshGo")}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Button>
        <button
          type="button"
          onClick={onOpenTour}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md text-xs font-semibold text-primary underline decoration-teal-line underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Compass className="size-3.5" aria-hidden="true" />
          {t("freshTour")}
        </button>
      </div>
    </section>
  );
}

function PipelineLedgerBody({ studentId, refreshKey }: { studentId: string; refreshKey: number }) {
  const { t, lang, geniffy, bootstrap } = useApp();
  const configured = Boolean(geniffy?.configured);
  const [attempts, setAttempts] = useState<StoreAttempt[]>([]);
  const [live, setLive] = useState(false);
  const [pollError, setPollError] = useState(false);
  const prev = useRef(new Map<string, string>());
  const [changed, setChanged] = useState<Set<string>>(new Set());

  useEffect(() => {
    prev.current.clear();
    setAttempts([]);
  }, [studentId]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      try {
        const s = await api<StudentState>("/api/memory/state");
        if (cancelled) return;
        setPollError(false);
        const fresh = new Set<string>();
        for (const a of s.attempts) {
          const before = prev.current.get(a.id);
          if (before && before !== a.memoryStatus) fresh.add(a.id);
          prev.current.set(a.id, a.memoryStatus);
        }
        setChanged(fresh);
        setAttempts(s.attempts);
        const inflight = s.attempts.some((a) => ACTIVE.has(a.memoryStatus));
        setLive(configured && inflight);
        if (configured && inflight) timer = setTimeout(tick, 3000);
      } catch {
        if (!cancelled) setPollError(true);
      }
    };
    void tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [studentId, refreshKey, configured]);

  const recent = attempts.slice(-6).reverse();
  const pollLabel = t(pollError ? "railPollOffline" : !configured ? "railPollLocal" : live ? "railPollSyncing" : "railPollDone");
  const topicFor = (qId: string) => {
    const topic = bootstrap?.questions.find((q) => q.id === qId)?.topic;
    return topic ? topicName(bootstrap, topic, lang) : t("railPracticeQuestion");
  };

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{t("ledgerHint")}</span>
        <span className={cn("shrink-0 rounded-[5px] px-2 py-0.5 text-[0.68rem] font-semibold", live ? "bg-amber-tint text-terra" : "bg-paper-2 text-muted-foreground")}>
          {live && <span className="mr-1 inline-block size-1.5 animate-pulse rounded-full bg-amber-fill align-middle" aria-hidden="true" />}
          {pollLabel}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {recent.length === 0 && <Empty>{t("noLedger")}</Empty>}
        <AnimatePresence initial={false}>
          {recent.map((a) => {
            const reached = PIPELINE.indexOf(a.memoryStatus);
            const stages = reached >= 3 ? PIPELINE : PIPELINE.slice(0, 3);
            return (
              <motion.div
                key={a.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  boxShadow: changed.has(a.id) ? ["0 0 0 3px var(--amber-tint)", "0 0 0 0px rgba(0,0,0,0)"] : "0 0 0 0px rgba(0,0,0,0)",
                }}
                transition={{ duration: 0.3 }}
                className="flex min-w-0 flex-col gap-1.5 rounded-[10px] border border-border bg-white px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="tnum font-mono text-[0.72rem] font-semibold text-foreground">
                    {a.createdAt.slice(0, 10)} · {topicFor(a.questionId)}
                  </strong>
                  <Tag tone={a.correct ? "mastered" : "active"}>
                    {a.correct ? <Check className="size-3" aria-hidden="true" /> : <X className="size-3" aria-hidden="true" />}
                    {t(a.correct ? "railSolved" : "railMistake")}
                  </Tag>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  {a.memoryStatus === "failed" ? (
                    <Pill state="failed" label={t(LABEL.failed)} />
                  ) : (
                    stages.map((stage, i) => (
                      <Pill key={stage} label={t(LABEL[stage])} state={i < reached ? "done" : i === reached ? "current" : "todo"} />
                    ))
                  )}
                </div>
                {a.lastError && <span className="text-xs text-muted-foreground">{a.lastError}</span>}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Pill({ label, state }: { label: string; state: "done" | "current" | "todo" | "failed" }) {
  return (
    <motion.span
      key={`${label}-${state}`}
      initial={state === "current" ? { scale: 0.85, opacity: 0.4 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={cn(
        "rounded-full px-2 py-px text-[0.66rem] font-semibold whitespace-nowrap",
        state === "done" && "bg-emerald-tint text-emerald",
        state === "current" && "bg-amber-tint text-terra",
        state === "todo" && "border border-dashed border-line-2 text-faint",
        state === "failed" && "bg-danger-tint text-destructive"
      )}
    >
      {label}
    </motion.span>
  );
}
