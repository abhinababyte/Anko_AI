import NumberFlow from "@number-flow/react";
import { Check, Database, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Empty, ItemCard, Tag } from "@/components/bits";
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
import { api } from "@/lib/api";
import type { MemoryStatus, StoreAttempt, StudentState, UiStudent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const ACTIVE = new Set<MemoryStatus>(["pending_write", "reading", "correction_pending"]);
const PIPELINE: MemoryStatus[] = ["pending_write", "reading", "learned", "correction_pending", "corrected"];
const LABEL: Record<string, string> = {
  pending_write: "Saving",
  reading: "Indexing",
  learned: "Saved",
  correction_pending: "Retiring",
  corrected: "Mastered",
  failed: "Retry Needed",
};

/**
 * Compact live "Active Mistake Memory" drawer on the Student Studio right rail.
 */
export function ActiveMemoryDrawer({
  studentId,
  studentName,
  student,
  refreshKey,
  onOpenVault,
  onForget,
  forgetting,
}: {
  studentId: string;
  studentName: string;
  student: UiStudent | null;
  refreshKey: number;
  onOpenVault: () => void;
  onForget: () => Promise<void>;
  forgetting: boolean;
}) {
  const { t, lang, bootstrap } = useApp();
  const [subTab, setSubTab] = useState<"mistakes" | "pipeline" | "attempts">("mistakes");
  const misconceptions = student?.misconceptions ?? [];
  const activeCount = misconceptions.filter((m) => m.status === "active").length;
  const attempts = student?.recentAttempts ?? [];

  return (
    <aside aria-label="Active Mistake Memory drawer" className="lg:sticky lg:top-20">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
        <span className="marginalia">02 / MEMORY</span>
        <span className="tnum font-mono text-[0.68rem] font-semibold text-muted-foreground">2/2 mastery rule</span>
      </div>

      <div className="flex flex-col overflow-hidden rounded-[14px] border border-border bg-white shadow-[var(--shadow-card)]">
        {/* Drawer Header */}
        <div className="border-b border-border bg-background/70 px-4 pt-3.5 pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-editorial text-[1.08rem] font-semibold tracking-[-0.015em] text-foreground">
                {t("misconceptionTracker")}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">Private to {studentName}</p>
            </div>
            <Tag tone={activeCount > 0 ? "active" : "mastered"} className="font-mono">
              {activeCount} active
            </Tag>
          </div>

          {/* Sub-View Switcher inside Recessed #F3EFE6 Track */}
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-[8px] border border-border bg-paper-2 p-0.5" role="tablist">
            {(
              [
                { id: "mistakes", label: `Traps (${misconceptions.length})` },
                { id: "pipeline", label: "Activity" },
                { id: "attempts", label: `History (${attempts.length})` },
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
                      className="absolute inset-0 rounded-[6px] bg-white shadow-[0_1px_2px_rgb(20_23_26/0.08)]"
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
          {subTab === "mistakes" && (
            <motion.div
              key="mistakes"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-2.5"
            >
              {misconceptions.length === 0 ? (
                <AdaptationGuide lang={lang} />
              ) : (
                misconceptions.map((m) => {
                  const def = bootstrap?.misconceptions[m.misconceptionId];
                  const mastered = m.status === "mastered";
                  const target = def?.masteryTarget || 2;
                  const streak = mastered ? target : m.streak;
                  return (
                    <TiltCard key={m.misconceptionId} maxTilt={2.5} scale={1.008} className="rounded-[12px]">
                      <ItemCard accent={mastered ? "emerald" : "amber"} dashed={mastered}>
                        <div className="flex items-start justify-between gap-2">
                          <strong className="min-w-0 text-sm text-foreground">
                            {def ? (lang === "bn" ? def.titleBn : def.titleEn) : m.misconceptionId}
                          </strong>
                          <Tag tone={mastered ? "mastered" : "active"}>
                            <span className="mr-1 inline-flex gap-0.5" aria-hidden="true">
                              {Array.from({ length: target }, (_, i) => (
                                <span
                                  key={i}
                                  className={cn(
                                    "size-1.5 rounded-full",
                                    i < streak ? (mastered ? "bg-primary" : "bg-amber") : "border border-current/40 bg-transparent"
                                  )}
                                />
                              ))}
                            </span>
                            {mastered ? (
                              <>
                                <Check className="size-3" aria-hidden="true" />
                                Mastered
                              </>
                            ) : (
                              <>
                                <NumberFlow value={m.streak} />/{target}
                              </>
                            )}
                          </Tag>
                        </div>
                        <span className="tnum font-mono text-[0.7rem] text-muted-foreground">
                          {mastered
                            ? `Mastered ${m.masteredDate || m.lastUpdatedDate}`
                            : `First seen ${m.firstSeenDate} · ${m.wrongCount}× missed`}
                        </span>
                        {m.lastReasoning && <span className="text-xs text-ink-2 italic">“{m.lastReasoning}”</span>}
                      </ItemCard>
                    </TiltCard>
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

          {subTab === "attempts" && (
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
                      {a.date} · {a.topic}
                    </strong>
                    <Tag tone={a.correct ? "mastered" : "active"}>
                      {a.correct ? <Check className="size-3" aria-hidden="true" /> : <X className="size-3" aria-hidden="true" />}
                      {a.correct ? "Solved" : "Mistake"}
                    </Tag>
                  </div>
                  <span className="text-xs text-foreground">
                    {a.questionText} → <strong className="font-mono">“{a.studentAnswer}”</strong>
                  </span>
                  <span className="text-xs text-muted-foreground italic">“{a.reasoning}”</span>
                </ItemCard>
              ))}
            </motion.div>
          )}
        </div>

        {/* Subtle Privacy & Forget Me Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/70 px-4 py-2.5">
          <Button type="button" variant="outline" size="sm" className="h-8 bg-white px-2.5 text-xs" onClick={onOpenVault}>
            <Database className="size-3.5 text-primary" aria-hidden="true" />
            Inspect &amp; Edit
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                disabled={forgetting}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-[#FEE2E2] hover:text-destructive active:scale-[0.98] disabled:opacity-50"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                {t("forgetMeBtn")}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Erase {studentName}'s memory?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently erases {studentName}'s personal memory space and attempt history (attempts, streaks, and
                  mastered records). The shared class syllabus is never touched.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep memory</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void onForget()}>
                  Erase my memory
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </aside>
  );
}

/** Visual 3-Step Adaptation Guide displayed when active misconceptions = 0 so the margin rail has zero dead space. */
function AdaptationGuide({ lang }: { lang: "en" | "bn" }) {
  const bn = lang === "bn";
  const steps = bn
    ? [
        { n: "01", title: "ভুল ধরন চিহ্নিত হয়", desc: "কোনো ধাপে ভুল হলে কারণসহ নোট সেভ হয়।", tone: "amber" },
        { n: "02", title: "পরে নতুন অঙ্কে ফেরে", desc: "কয়েক দিন পর সেই দুর্বল ধাপ লক্ষ্য করে নতুন প্রশ্ন আসে।", tone: "amber" },
        { n: "03", title: "২/২ সমাধানে রিটায়ার", desc: "টানা দুইবার ঠিক করলে অধ্যায়টি মাস্টার্ড হয়।", tone: "teal" },
      ]
    : [
        { n: "01", title: "Catch the Reasoning Slip", desc: "Solve a problem or try Step 1 in the navbar to log how you solved it.", tone: "amber" },
        { n: "02", title: "Surface Fresh Practice", desc: "Days later, Shikkhok builds a fresh question around that exact step.", tone: "amber" },
        { n: "03", title: "Retire After 2/2 Right", desc: "Two consecutive right answers clear the trap permanently.", tone: "teal" },
      ];

  return (
    <div className="space-y-2 rounded-[11px] border border-border bg-paper-2/55 p-3">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
        <span className="text-xs font-bold text-foreground">{bn ? "টিউটর যেভাবে শেখে" : "How Shikkhok Adapts to You"}</span>
        <span className="rounded-[5px] bg-white px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold text-primary">
          {bn ? "প্রস্তুত" : "Fresh Start"}
        </span>
      </div>
      <ol className="space-y-2">
        {steps.map((s) => (
          <li key={s.n} className="flex items-start gap-2.5 rounded-[9px] border border-border bg-white p-2.5">
            <span
              className={cn(
                "tnum mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] font-mono text-[0.68rem] font-bold",
                s.tone === "teal" ? "bg-cobalt-tint text-primary" : "bg-amber-tint text-terra"
              )}
            >
              {s.n}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground">{s.title}</div>
              <p className="mt-0.5 text-[0.75rem] leading-snug text-muted-foreground">{s.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PipelineLedgerBody({ studentId, refreshKey }: { studentId: string; refreshKey: number }) {
  const { t, geniffy, bootstrap } = useApp();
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
  const pollLabel = pollError ? "offline" : !configured ? "local cache" : live ? "syncing" : "up to date";
  const topicFor = (qId: string) => bootstrap?.questions.find((q) => q.id === qId)?.topic ?? "Practice Question";

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{t("ledgerHint")}</span>
        <span className={cn("shrink-0 rounded-[5px] px-2 py-0.5 text-[0.68rem] font-semibold", live ? "bg-amber-tint text-terra" : "bg-paper-2 text-muted-foreground")}>
          {live && <span className="mr-1 inline-block size-1.5 animate-pulse rounded-full bg-amber align-middle" aria-hidden="true" />}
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
                    {a.correct ? "Solved" : "Mistake"}
                  </Tag>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  {a.memoryStatus === "failed" ? (
                    <Pill state="failed" label={LABEL.failed} />
                  ) : (
                    stages.map((stage, i) => (
                      <Pill key={stage} label={LABEL[stage]} state={i < reached ? "done" : i === reached ? "current" : "todo"} />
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
        state === "failed" && "bg-[#FEE2E2] text-destructive"
      )}
    >
      {label}
    </motion.span>
  );
}
