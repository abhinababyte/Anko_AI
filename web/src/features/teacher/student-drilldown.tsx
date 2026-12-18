import { Check, Loader2, RotateCcw, UserSearch, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Empty, ErrorBanner, ItemCard } from "@/components/bits";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import type { Drilldown } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export function DrillPlaceholder() {
  return (
    <section className="rounded-[14px] border border-dashed border-line-2 bg-paper-2/60 p-5 text-center">
      <UserSearch className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
      <h3 className="font-editorial mt-2 text-base font-semibold text-foreground">Student Drill-Down &amp; Memory Override</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Click any misconception bar or student chip to inspect their timeline and reopen mastered traps.
      </p>
    </section>
  );
}

export function DrillPanel({
  drill,
  loading,
  error,
  onRetry,
  onClose,
  onReopen,
}: {
  drill: Drilldown | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onClose: () => void;
  onReopen: (id: string, note: string) => Promise<void>;
}) {
  const { lang } = useApp();
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reopenedNotice, setReopenedNotice] = useState<string | null>(null);

  useEffect(() => {
    setReopenedNotice(null);
    setNote("");
  }, [drill?.profile.id]);

  if (loading && !drill) {
    return (
      <div className="space-y-3 py-1" aria-label="Loading student drill-down">
        <Skeleton className="h-16 w-full rounded-[10px]" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (error && !drill) {
    return <ErrorBanner message={error} onRetry={onRetry} />;
  }

  if (!drill) return null;

  const style = { en: "English", bn: "বাংলা", banglish: "Banglish" }[drill.profile.reasoningStyle];

  return (
    <div className={cn(loading && "opacity-70 transition-opacity")}>
      {/* Strictly Light Editorial Inspector Header */}
      <div className="flex items-start justify-between gap-3 rounded-[11px] border border-border bg-paper-2/75 p-3.5">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <div
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-[8px] border border-teal-line bg-cobalt-tint font-mono text-xs font-bold text-primary"
          >
            {drill.profile.name
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? "")
              .join("")}
          </div>
          <div className="min-w-0">
            <div className="marginalia text-primary">02 / STUDENT DRILL-DOWN</div>
            <h3 className="font-editorial mt-0.5 text-xl font-semibold tracking-[-0.015em] text-foreground">{drill.profile.name}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {drill.profile.exam} · Reasons in {style}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close student panel"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[7px] border border-border bg-white text-muted-foreground transition-colors hover:border-line-2 hover:text-foreground active:scale-[0.98]"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={onRetry} className="mt-3" />}

      {/* Unified Remedial Memory Override Controls */}
      <div className="mt-3.5 rounded-[11px] border border-line-2 bg-paper-2/75 p-3.5">
        <div className="text-xs font-bold text-foreground">Remedial Memory Override</div>
        <label className="mt-1.5 flex flex-col gap-1.5 text-xs font-medium text-ink-2">
          Teacher observation note (optional, saved when reopening)
          <input
            className="h-9 w-full min-w-0 rounded-[8px] border border-line-2 bg-white px-3 text-sm font-medium focus:border-primary focus:ring-[3px] focus:ring-primary/20 focus:outline-none"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Made the same slip in today's class test"
          />
        </label>

        <h4 className="mt-3.5 text-xs font-bold text-primary">Mastered Concepts ({drill.mastered.length})</h4>
        <div className="mt-2 flex flex-col gap-2">
          {reopenedNotice && (
            <p role="status" className="rounded-lg border border-amber-line bg-amber-tint px-3 py-2 text-xs font-semibold text-terra">
              {reopenedNotice}
            </p>
          )}
          {drill.mastered.length === 0 && <Empty className="py-3 text-xs">No mastered concepts to reopen.</Empty>}
          {drill.mastered.map((m) => (
            <ItemCard key={m.misconceptionId} accent="emerald">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <strong className="inline-flex min-w-0 items-center gap-1.5 text-sm">
                  <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  {lang === "bn" ? m.titleBn : m.titleEn}
                </strong>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className="min-h-8 border-[#FECACA] bg-white text-destructive hover:bg-destructive hover:text-white"
                  disabled={busyId === m.misconceptionId}
                  onClick={async () => {
                    setBusyId(m.misconceptionId);
                    setReopenedNotice(null);
                    try {
                      await onReopen(m.misconceptionId, note.trim());
                      setNote("");
                      setReopenedNotice(
                        `Reopened ${lang === "bn" ? m.titleBn : m.titleEn} — student must solve 2/2 consecutively to retire again.`
                      );
                    } finally {
                      setBusyId(null);
                    }
                  }}
                >
                  {busyId === m.misconceptionId ? (
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="size-3" aria-hidden="true" />
                  )}
                  Reopen Misconception
                </Button>
              </div>
              <span className="tnum font-mono text-xs text-muted-foreground">Mastered {m.masteredDate || ""}</span>
            </ItemCard>
          ))}
        </div>
      </div>

      <h4 className="mt-4 text-xs font-bold text-terra">Active Mistakes ({drill.active.length})</h4>
      <div className="mt-2 flex flex-col gap-2">
        {drill.active.length === 0 && <Empty>No active mistakes.</Empty>}
        {drill.active.map((m) => (
          <ItemCard key={m.misconceptionId} accent="amber">
            <strong className="text-sm">{lang === "bn" ? m.titleBn : m.titleEn}</strong>
            <span className="tnum font-mono text-xs text-muted-foreground">
              Streak {m.streak}/{m.required} · {m.wrongCount} wrong · First seen {m.firstSeenDate}
            </span>
            {m.lastReasoning && <span className="text-sm text-ink-2 italic">“{m.lastReasoning}”</span>}
          </ItemCard>
        ))}
      </div>

      <h4 className="mt-4 text-xs font-bold text-muted-foreground">Activity Timeline</h4>
      <ol className="mt-2 flex max-h-[280px] flex-col overflow-auto">
        {drill.observations.map((o) => (
          <TimelineItem key={o.id} tone="amber">
            <span className="font-semibold text-terra">
              {o.date || o.createdAt.slice(0, 10)} · Teacher reopened concept
              {o.note ? ` — “${o.note}”` : ""}
            </span>
          </TimelineItem>
        ))}
        {drill.timeline.map((a) => (
          <TimelineItem key={a.id} tone={a.correct ? "emerald" : "amber"}>
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span>{a.date} · {a.topic || "Practice question"}</span>
              <span className={cn("inline-flex items-center gap-0.5 font-semibold", a.correct ? "text-primary" : "text-terra")}>
                {a.correct ? <Check className="size-3" aria-hidden="true" /> : <X className="size-3" aria-hidden="true" />}
                “{a.answer}”
              </span>
            </span>
            {a.reasoning && <span className="text-muted-foreground italic">“{a.reasoning}”</span>}
          </TimelineItem>
        ))}
        {drill.timeline.length === 0 && drill.observations.length === 0 && <Empty>No attempts yet.</Empty>}
      </ol>
    </div>
  );
}

function TimelineItem({ tone, children }: { tone: "emerald" | "amber"; children: ReactNode }) {
  const ring = { emerald: "border-primary", amber: "border-amber rounded-[2px]" }[tone];
  return (
    <li className="tnum relative flex flex-col pt-1.5 pb-2 pl-5 text-[0.8rem] [overflow-wrap:anywhere] before:absolute before:top-0 before:bottom-0 before:left-[4px] before:w-px before:bg-line-2">
      <span aria-hidden="true" className={cn("absolute top-[11px] left-0 z-10 size-[9px] rounded-full border-2 bg-white", ring)} />
      {children}
    </li>
  );
}
