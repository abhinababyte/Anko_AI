import NumberFlow from "@number-flow/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Empty, ItemCard, Tag } from "@/components/bits";
import { api, asUser } from "@/lib/api";
import type { MemoryStatus, StoreAttempt, StudentState, UiStudent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const ACTIVE = new Set<MemoryStatus>(["pending_write", "reading", "correction_pending"]);
const PIPELINE: MemoryStatus[] = ["pending_write", "reading", "learned", "correction_pending", "corrected"];
const LABEL: Record<string, string> = {
  pending_write: "pending_write",
  reading: "reading",
  learned: "learned ✓",
  correction_pending: "correction_pending",
  corrected: "corrected ✓",
  failed: "failed ✗",
};

function RailCard({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-[14px] border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[0.92rem] font-bold">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/**
 * Live memory pipeline. Polls GET /api/memory/state every 3 s ONLY while some attempt is
 * pending_write | reading | correction_pending (and Geniffy is configured) — same rule as before.
 */
export function PipelineLedger({ refreshKey }: { refreshKey: number }) {
  const { t, studentId, geniffy } = useApp();
  const configured = Boolean(geniffy?.configured);
  const [attempts, setAttempts] = useState<StoreAttempt[]>([]);
  const [live, setLive] = useState(false);
  const prev = useRef(new Map<string, string>());
  const [changed, setChanged] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        const s = await asUser(studentId, () => api<StudentState>("/api/memory/state"));
        if (cancelled) return;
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
        /* the tutor card reports errors; the ledger just stays as it was */
      }
    };
    void tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [studentId, refreshKey, configured]);

  const recent = attempts.slice(-6).reverse();
  const pollLabel = !configured ? "local only — no Geniffy key" : live ? "live · 3s" : "idle";

  return (
    <RailCard
      title={t("ledgerTitle")}
      aside={
        <span className={cn("rounded-full px-2 py-0.5 font-mono text-[0.68rem]", live ? "bg-amber-tint text-amber" : "bg-paper-2 text-muted-foreground")}>
          {live && <span className="mr-1 inline-block size-1.5 animate-pulse rounded-full bg-amber align-middle" aria-hidden="true" />}
          {pollLabel}
        </span>
      }
    >
      <p className="mt-1 text-sm text-muted-foreground">{t("ledgerHint")}</p>
      <div className="mt-3 flex flex-col gap-2">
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
                transition={{ duration: 0.35 }}
                className="flex min-w-0 flex-col gap-1.5 rounded-[10px] border bg-white px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="tnum font-mono text-[0.72rem] font-semibold">
                    {a.createdAt.slice(0, 10)} · {a.questionId}
                  </strong>
                  <Tag tone={a.correct ? "mastered" : "active"}>{a.correct ? "✓" : a.misconception || "✗"}</Tag>
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  {a.memoryStatus === "failed" ? (
                    <Pill state="failed" label={LABEL.failed} />
                  ) : (
                    stages.map((stage, i) => (
                      <Pill key={stage} label={LABEL[stage]} state={i < reached ? "done" : i === reached ? "current" : "todo"} />
                    ))
                  )}
                </div>
                {a.lastError && <span className="text-xs text-muted-foreground">last error: {a.lastError}</span>}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </RailCard>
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
        "rounded-full px-1.5 py-px font-mono text-[0.65rem] font-semibold whitespace-nowrap",
        state === "done" && "bg-emerald-tint text-emerald",
        state === "current" && "bg-amber-tint text-amber",
        state === "todo" && "border border-dashed border-line-2 text-faint",
        state === "failed" && "bg-[#fbe8eb] text-destructive"
      )}
    >
      {label}
      {state === "current" && <span className="ml-1 inline-block size-1 animate-pulse rounded-full bg-current align-middle" aria-hidden="true" />}
    </motion.span>
  );
}

export function MisconceptionTracker({ student }: { student: UiStudent | null }) {
  const { t, lang, bootstrap } = useApp();
  const items = student?.misconceptions ?? [];
  return (
    <RailCard title={t("misconceptionTracker")}>
      <p className="mt-1 text-sm text-muted-foreground">{t("trackerHint")}</p>
      <div className="mt-3 flex flex-col gap-2">
        {items.length === 0 && <Empty>{t("noMisconceptions")}</Empty>}
        {items.map((m) => {
          const def = bootstrap?.misconceptions[m.misconceptionId];
          const mastered = m.status === "mastered";
          return (
            <ItemCard key={m.misconceptionId} accent={mastered ? "emerald" : "terra"}>
              <div className="flex items-start justify-between gap-2">
                <strong className="min-w-0 text-sm">{def ? (lang === "bn" ? def.titleBn : def.titleEn) : m.misconceptionId}</strong>
                <Tag tone={mastered ? "mastered" : "active"}>
                  {mastered ? (
                    `MASTERED (${m.masteredDate || m.lastUpdatedDate})`
                  ) : (
                    <>
                      ACTIVE · Streak <NumberFlow value={m.streak} />/{def?.masteryTarget || 2}
                    </>
                  )}
                </Tag>
              </div>
              <span className="tnum text-sm text-muted-foreground">
                First seen: {m.firstSeenDate} · Wrong count: {m.wrongCount} · Reasoning: “{m.lastReasoning}”
              </span>
            </ItemCard>
          );
        })}
      </div>
    </RailCard>
  );
}

export function RecentAttempts({ student }: { student: UiStudent | null }) {
  const { t } = useApp();
  const attempts = student?.recentAttempts ?? [];
  return (
    <RailCard title={t("recentAttempts")}>
      <div className="mt-3 flex flex-col gap-2">
        {attempts.length === 0 && <Empty>{t("noAttempts")}</Empty>}
        {attempts.map((a) => (
          <ItemCard key={a.id} accent={a.correct ? "emerald" : "terra"}>
            <div className="flex items-start justify-between gap-2">
              <strong className="tnum min-w-0 text-sm">
                {a.date} · {a.topic}
              </strong>
              <Tag tone={a.correct ? "mastered" : "active"}>{a.correct ? "Correct" : "Misconception"}</Tag>
            </div>
            <span className="text-sm">
              {a.questionText} → “{a.studentAnswer}”
            </span>
            <span className="text-sm text-muted-foreground">
              Reasoning: “{a.reasoning}”{a.memoryStatus ? ` · memory: ${a.memoryStatus}` : ""}
            </span>
          </ItemCard>
        ))}
      </div>
    </RailCard>
  );
}
