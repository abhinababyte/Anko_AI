import { ArrowRight, Check, Loader2, RotateCcw, UserSearch, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Empty, ErrorBanner, ItemCard, StudentQuote, Tag } from "@/components/bits";
import { ConfidentSlipPill, JourneyTimeline } from "@/components/journey-timeline";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { examName } from "@/lib/curriculum";
import { fill } from "@/lib/humanize";
import { localDigits } from "@/lib/helpers";
import type { DrillRow, Drilldown, TeacherOverview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

/** Most active traps first, then confident blind spots, then wrong answers; the name settles a tie. */
export function topAtRisk(overview: TeacherOverview | null) {
  const byId = new Map<string, { id: string; name: string; traps: number; blind: number; wrong: number }>();
  for (const row of overview?.rankedMisconceptions ?? []) {
    for (const s of row.activeStudents) {
      const e = byId.get(s.id) ?? { id: s.id, name: s.name, traps: 0, blind: 0, wrong: 0 };
      e.traps += 1;
      e.blind += s.confidentBlindSpots;
      e.wrong += s.wrongCount;
      byId.set(s.id, e);
    }
  }
  return (
    [...byId.values()].sort(
      (a, b) => b.traps - a.traps || b.blind - a.blind || b.wrong - a.wrong || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
    )[0] ?? null
  );
}

/** Nobody picked yet: offer the student who needs the teacher most, from the class data already on screen. */
export function DrillPlaceholder({
  overview,
  inChapter,
  onInspect,
}: {
  overview: TeacherOverview | null;
  /** the page is filtered to one chapter, so the counts are for that chapter only */
  inChapter: boolean;
  onInspect: (id: string) => void;
}) {
  const { t, lang } = useApp();
  const top = useMemo(() => topAtRisk(overview), [overview]);
  const n = (v: number) => localDigits(v, lang);
  return (
    <section data-testid="drill-placeholder" aria-label={t("drillLabel")} className="rounded-[14px] border border-dashed border-line-2 bg-paper-2/60 p-5">
      <h2 className="font-editorial flex items-center gap-2 text-base font-semibold text-foreground">
        <UserSearch className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        {t("drillTitle")}
      </h2>
      {top ? (
        <>
          <div className="mt-3 rounded-[10px] border border-amber-line bg-white p-3.5">
            <p className="text-xs font-semibold text-muted-foreground">{t("riskEyebrow")}</p>
            <p className="font-editorial mt-0.5 text-lg leading-tight font-semibold text-foreground">{top.name}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              <Tag tone="active">{fill(t(top.traps === 1 ? "riskTrapOne" : "riskTrapMany"), { n: n(top.traps) })}</Tag>
              {top.blind > 0 && <Tag tone="err">{fill(t(top.blind === 1 ? "riskBlindOne" : "riskBlindMany"), { n: n(top.blind) })}</Tag>}
              {inChapter && <Tag>{t("riskInChapter")}</Tag>}
            </div>
            <Button type="button" size="sm" data-testid="inspect-top-risk" className="mt-3 min-h-9 w-full" onClick={() => onInspect(top.id)}>
              {t("riskInspect")}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t("drillHint")}</p>
        </>
      ) : (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t(overview ? "riskNone" : "drillHint")}</p>
      )}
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
  const { lang, t, user, bootstrap } = useApp();
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reopenedNotice, setReopenedNotice] = useState<string | null>(null);

  useEffect(() => {
    setReopenedNotice(null);
    setNote("");
  }, [drill?.profile.id]);

  if (loading && !drill) {
    return (
      <div className="space-y-3 py-1" aria-label={t("drillLoading")}>
        <Skeleton className="h-16 w-full rounded-[10px]" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (error && !drill) {
    return <ErrorBanner message={error} onRetry={onRetry} retryLabel={t("retryBtn")} />;
  }

  if (!drill) return null;

  const style = t(({ en: "styleEn", bn: "styleBn", banglish: "styleBanglish" } as const)[drill.profile.reasoningStyle]);
  const exam = (lang === "bn" && examName(bootstrap, user?.exam, lang)) || drill.profile.exam;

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
            <div className="marginalia text-primary">{t("drillEyebrow")}</div>
            <h3 className="font-editorial mt-0.5 text-xl font-semibold tracking-[-0.015em] text-foreground">{drill.profile.name}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {fill(t("drillReasons"), { exam, style })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("drillClose")}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[7px] border border-border bg-white text-muted-foreground transition-colors hover:border-line-2 hover:text-foreground active:scale-[0.98]"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={onRetry} retryLabel={t("retryBtn")} className="mt-3" />}

      {/* Unified Remedial Memory Override Controls */}
      <div className="mt-3.5 rounded-[11px] border border-line-2 bg-paper-2/75 p-3.5">
        <div className="text-xs font-bold text-foreground">{t("drillOverride")}</div>
        <label className="mt-1.5 flex flex-col gap-1.5 text-xs font-medium text-ink-2">
          {t("drillNote")}
          <input
            className="h-9 w-full min-w-0 rounded-[8px] border border-line-2 bg-white px-3 text-sm font-medium focus:border-ring focus:ring-[3px] focus:ring-ring/20 focus:outline-none"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("drillNotePlaceholder")}
          />
        </label>

        <h4 className="mt-3.5 text-xs font-bold text-emerald">{fill(t("drillMastered"), { n: drill.mastered.length })}</h4>
        <div className="mt-2 flex flex-col gap-2">
          {reopenedNotice && (
            <p role="status" className="rounded-lg border border-amber-line bg-amber-tint px-3 py-2 text-xs font-semibold text-terra">
              {reopenedNotice}
            </p>
          )}
          {drill.mastered.length === 0 && <Empty className="py-3 text-xs">{t("drillNoMastered")}</Empty>}
          {drill.mastered.map((m) => (
            <ItemCard key={m.misconceptionId} accent="emerald">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <strong className="inline-flex min-w-0 items-center gap-1.5 text-sm">
                  <Check className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                  {lang === "bn" ? m.titleBn : m.titleEn}
                </strong>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className="min-h-8 border-danger-line bg-white text-destructive hover:bg-destructive hover:text-white"
                  disabled={busyId === m.misconceptionId}
                  onClick={async () => {
                    setBusyId(m.misconceptionId);
                    setReopenedNotice(null);
                    try {
                      await onReopen(m.misconceptionId, note.trim());
                      setNote("");
                      setReopenedNotice(fill(t("drillReopened"), { title: lang === "bn" ? m.titleBn : m.titleEn }));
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
                  {t("drillReopen")}
                </Button>
              </div>
              <span className="tnum font-mono text-xs text-muted-foreground">{fill(t("drillMasteredOn"), { date: m.masteredDate || "" })}</span>
              <RiskPills row={m} />
            </ItemCard>
          ))}
        </div>
      </div>

      <h4 className="mt-4 text-xs font-bold text-terra">{fill(t("drillActive"), { n: drill.active.length })}</h4>
      <div className="mt-2 flex flex-col gap-2">
        {drill.active.length === 0 && <Empty>{t("drillNoActive")}</Empty>}
        {drill.active.map((m) => (
          <ItemCard key={m.misconceptionId} accent="amber">
            <strong className="text-sm">{lang === "bn" ? m.titleBn : m.titleEn}</strong>
            <span className="tnum font-mono text-xs text-muted-foreground">
              {fill(t("drillRow"), { streak: `${m.streak}/${m.required}`, n: m.wrongCount, date: m.firstSeenDate })}
            </span>
            {m.lastReasoning && <StudentQuote text={m.lastReasoning} className="text-sm text-ink-2" />}
            <RiskPills row={m} />
          </ItemCard>
        ))}
      </div>

      <h4 className="mt-4 text-xs font-bold text-muted-foreground">
        {t("journeyTitle")} <span className="font-medium">· {t("journeyHint")}</span>
      </h4>
      <div className="mt-2 max-h-[360px] overflow-auto overscroll-contain rounded-[11px] border border-border bg-white p-3">
        <JourneyTimeline events={drill.journey} />
      </div>
    </div>
  );
}

/** Confident slips and relapses of one trap; nothing when there are none. */
function RiskPills({ row }: { row: DrillRow }) {
  const { t } = useApp();
  if (!row.confidentBlindSpots && !row.relapseCount) return null;
  return (
    <div className="flex flex-wrap gap-1">
      <ConfidentSlipPill count={row.confidentBlindSpots} />
      {row.relapseCount > 0 && (
        <Tag tone="active">
          <RotateCcw className="size-3" aria-hidden="true" />
          {t("relapsedCount")} ×{row.relapseCount}
        </Tag>
      )}
    </div>
  );
}
