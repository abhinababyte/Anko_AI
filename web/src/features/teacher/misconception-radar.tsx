import { Check, RefreshCw, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo } from "react";
import { Empty, ErrorBanner, SectionTitle, StudentQuote, Tag } from "@/components/bits";
import { ConfidentSlipPill } from "@/components/journey-timeline";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { fill } from "@/lib/humanize";
import type { RankedMisconception, TeacherOverview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const EASE = [0.22, 1, 0.36, 1] as const;

export function MisconceptionRadar({
  overview,
  loading,
  error,
  filter,
  onFilterChange,
  drillId,
  onSelectStudent,
  onRefresh,
  onSync,
  syncing,
  syncStatus,
}: {
  overview: TeacherOverview | null;
  loading: boolean;
  error: string | null;
  filter: string;
  onFilterChange: (id: string) => void;
  drillId: string | null;
  onSelectStudent: (id: string | null) => void;
  onRefresh: () => void;
  onSync: () => void;
  syncing: boolean;
  syncStatus: string;
}) {
  const { t, lang } = useApp();
  const ranked = overview?.rankedMisconceptions ?? [];
  const totalStudents = overview?.metrics.totalStudents || 1;

  const rankIndex = useMemo(() => {
    const map = new Map<string, number>();
    ranked.forEach((r, idx) => map.set(r.misconception.id, idx + 1));
    return map;
  }, [ranked]);

  const rows = useMemo(() => ranked.filter((r) => filter === "all" || r.misconception.id === filter), [ranked, filter]);

  const handleBarClick = (row: RankedMisconception) => {
    const id = row.misconception.id;
    const isSame = filter === id;
    onFilterChange(isSame ? "all" : id);
    if (!isSame) {
      const targetStudent = row.activeStudents[0]?.id ?? row.masteredStudents[0]?.id ?? null;
      if (targetStudent) onSelectStudent(targetStudent);
    }
  };

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");

  return (
    <section className="min-w-0 rounded-[14px] border border-border bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="marginalia">{t("radarEyebrow")}</span>
        <span className="tnum font-mono text-[0.68rem] text-muted-foreground">{t("radarHint")}</span>
      </div>
      <SectionTitle title={t("teacherBatchTitle")} subtitle={t("teacherBatchSubtitle")}>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="h-9 bg-white" onClick={onRefresh} disabled={loading}>
            <RotateCcw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
            {t("radarRefresh")}
          </Button>
          <Button type="button" size="sm" className="h-9" onClick={onSync} disabled={syncing}>
            <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} aria-hidden="true" />
            {t("radarSync")}
          </Button>
        </div>
      </SectionTitle>

      {error && <ErrorBanner message={error} onRetry={onRefresh} retryLabel={t("retryBtn")} className="mt-4" />}

      {syncStatus && (
        <p role="status" className="mt-3 rounded-lg border border-border bg-paper-2/70 px-3 py-2 text-xs font-medium text-ink-2">
          {syncStatus}
        </p>
      )}

      {/* Interactive Stacked Misconception Bars with Clickable Student Initials */}
      {ranked.length > 0 && (
        <div className="mt-5 rounded-[12px] border border-border bg-paper-2/50 p-4" aria-label={t("radarBars")}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-foreground">{t("radarBreakdown")}</span>
              {filter !== "all" && (
                <button
                  type="button"
                  onClick={() => onFilterChange("all")}
                  className="cursor-pointer rounded-[6px] border border-border bg-white px-2 py-0.5 text-[0.7rem] font-semibold text-primary hover:border-primary active:scale-[0.98]"
                >
                  {fill(t("radarShowAll"), { n: ranked.length })}
                </button>
              )}
            </div>
            <div className="flex items-center gap-3 text-[0.7rem] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-[2px] bg-amber-fill" aria-hidden="true" /> {t("radarActive")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-[2px] bg-emerald" aria-hidden="true" /> {t("radarMastered")}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {ranked.map((r) => {
              const id = r.misconception.id;
              const selected = filter === id;
              const activePct = Math.min(100, Math.round((r.activeStudents.length / totalStudents) * 100));
              const masteredPct = Math.min(100 - activePct, Math.round((r.masteredStudents.length / totalStudents) * 100));
              const title = lang === "bn" ? r.misconception.titleBn : r.misconception.titleEn;

              return (
                <div
                  key={id}
                  className={cn(
                    "rounded-[10px] border p-3 transition-colors",
                    selected ? "border-primary bg-white shadow-[0_1px_3px_rgb(18_26_43/0.06)]" : "border-border bg-background/85 hover:border-line-2 hover:bg-white"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleBarClick(r)}
                    aria-pressed={selected}
                    className="grid w-full cursor-pointer grid-cols-1 items-center gap-2.5 text-left sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.25fr)_auto]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="tnum shrink-0 font-mono text-xs font-bold text-faint">{String(rankIndex.get(id) ?? 0).padStart(2, "0")}</span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-foreground">{title}</div>
                        <div className="truncate text-[0.68rem] text-muted-foreground">
                          {lang === "bn" ? r.misconception.topicBn : r.misconception.topic}
                          {r.misconception.chapterTitleEn &&
                            ` · ${lang === "bn" ? r.misconception.chapterTitleBn ?? r.misconception.chapterTitleEn : r.misconception.chapterTitleEn}`}
                        </div>
                      </div>
                    </div>

                    {/* Stacked Proportional Bar */}
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full border border-border bg-paper-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${activePct}%` }}
                        transition={{ duration: 0.4, ease: EASE }}
                        className="h-full bg-amber-fill"
                        title={fill(t("radarNActive"), { n: r.activeStudents.length })}
                      />
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${masteredPct}%` }}
                        transition={{ duration: 0.4, delay: 0.05, ease: EASE }}
                        className="h-full bg-emerald"
                        title={fill(t("radarNMastered"), { n: r.masteredStudents.length })}
                      />
                    </div>

                    <div className="tnum flex items-center justify-end gap-2 font-mono text-[0.7rem]">
                      <span className="font-bold text-terra">
                        {r.activeStudents.length}/{totalStudents}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="font-semibold text-emerald">{fill(t("radarRetired"), { n: r.masteredStudents.length })}</span>
                    </div>
                  </button>

                  {/* Clickable Student Initials Strip */}
                  {(r.activeStudents.length > 0 || r.masteredStudents.length > 0) && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-2">
                      {r.activeStudents.map((st) => {
                        const isPicked = drillId === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => onSelectStudent(st.id)}
                            title={fill(t("radarMissed"), { name: st.name, n: st.wrongCount })}
                            className={cn(
                              "inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[0.68rem] font-semibold transition-all active:scale-[0.97]",
                              isPicked
                                ? "border-terra bg-amber-tint text-terra ring-1 ring-amber"
                                : "border-amber-line/80 bg-amber-tint/55 text-terra hover:border-amber hover:bg-amber-tint"
                            )}
                          >
                            <span className="font-mono font-bold">{initials(st.name)}</span>
                            <span className="text-ink-2">{st.name.split(" ")[0]}</span>
                          </button>
                        );
                      })}
                      {r.masteredStudents.map((st) => {
                        const isPicked = drillId === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => onSelectStudent(st.id)}
                            title={fill(t("radarStudentMastered"), { name: st.name })}
                            className={cn(
                              "inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[0.68rem] font-semibold transition-all active:scale-[0.97]",
                              isPicked
                                ? "border-emerald bg-emerald-tint text-emerald ring-1 ring-emerald"
                                : "border-emerald-line bg-emerald-tint/55 text-emerald hover:border-emerald hover:bg-emerald-tint"
                            )}
                          >
                            <span className="font-mono font-bold">{initials(st.name)}</span>
                            <span>{st.name.split(" ")[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Strictly Light Filter Controls */}
      {ranked.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={t("radarFilter")}>
          {[
            { id: "all", label: t("radarAll") },
            ...ranked.map((r) => ({
              id: r.misconception.id,
              label: `${lang === "bn" ? r.misconception.topicBn : r.misconception.topic} (${r.activeStudents.length})`,
            })),
          ].map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={filter === o.id}
              onClick={() => onFilterChange(o.id)}
              className={cn(
                "tnum relative min-h-8 cursor-pointer rounded-[7px] border px-3 py-1 text-xs font-semibold transition-colors active:scale-[0.98]",
                filter === o.id ? "border-primary text-white" : "border-border bg-background text-ink-2 hover:border-line-2"
              )}
            >
              {filter === o.id && (
                <motion.span
                  layoutId="radar-filter"
                  className="absolute inset-0 rounded-[7px] bg-primary"
                  transition={{ type: "spring", stiffness: 430, damping: 33 }}
                />
              )}
              <span className="relative z-10">{o.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Ranked Misconception Pods */}
      <div className="mt-4 flex flex-col gap-3">
        {!overview && loading && (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full rounded-[12px]" />
            <Skeleton className="h-32 w-full rounded-[12px]" />
          </div>
        )}
        {overview && rows.length === 0 && <Empty>{t("radarEmpty")}</Empty>}

        <AnimatePresence initial={false}>
          {rows.map((row) => (
            <motion.article
              key={row.misconception.id}
              layout="position"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="flex min-w-0 flex-col gap-2.5 rounded-[12px] border border-border bg-paper/75 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <strong className="font-editorial min-w-0 text-[1.06rem] font-semibold tracking-[-0.01em]">
                  <span className="tnum font-mono mr-2 text-sm text-faint">#{rankIndex.get(row.misconception.id) ?? 1}</span>
                  {lang === "bn" ? row.misconception.titleBn : row.misconception.titleEn}
                </strong>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ConfidentSlipPill count={row.confidentBlindSpots} />
                  {row.masteredStudents.length > 0 && <Tag tone="mastered">{fill(t("radarNMastered"), { n: row.masteredStudents.length })}</Tag>}
                  <Tag tone="active">
                    {fill(t("radarNActive"), { n: row.activeStudents.length })} · {fill(t("radarNWrong"), { n: row.totalWrongAttempts })}
                  </Tag>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">{lang === "bn" ? row.misconception.explanationBn : row.misconception.explanationEn}</p>

              <div className="flex flex-wrap gap-2">
                {row.activeStudents.map((st) => {
                  const selected = drillId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStudent(st.id)}
                      aria-pressed={selected}
                      className={cn(
                        "card-lift flex max-w-full min-w-0 cursor-pointer flex-col items-start gap-px rounded-[9px] border px-3 py-2 text-left text-xs text-ink-2",
                        selected
                          ? "border-primary bg-cobalt-tint ring-2 ring-primary/20"
                          : "border-border bg-white hover:border-ink-2"
                      )}
                    >
                      <strong className="tnum text-foreground">
                        {st.name} · <span className="font-mono text-terra">{st.wrongCount}×</span>
                      </strong>
                      <StudentQuote text={st.lastReasoning} className="text-muted-foreground" />
                      <ConfidentSlipPill count={st.confidentBlindSpots} className="my-0.5" />
                      <span className="text-[0.68rem] font-semibold text-faint">
                        {t(st.reasoningStyle === "banglish" ? "styleBanglish" : st.reasoningStyle === "bn" ? "styleBn" : "styleEn")}
                      </span>
                    </button>
                  );
                })}

                {row.masteredStudents.map((st) => {
                  const selected = drillId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStudent(st.id)}
                      aria-pressed={selected}
                      className={cn(
                        "tnum card-lift inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[9px] border bg-emerald-tint px-3 py-1.5 text-left text-xs font-semibold text-emerald",
                        selected ? "border-emerald ring-2 ring-emerald/25" : "border-emerald-line hover:border-emerald"
                      )}
                    >
                      <Check className="size-3.5 shrink-0" aria-hidden="true" />
                      {st.name} ({st.masteredDate || t("radarMastered")})
                    </button>
                  );
                })}
              </div>

              {row.syllabusLine && <p className="border-t border-border pt-2 text-xs text-muted-foreground">{t("radarRule")}: {(lang === "bn" && row.syllabusLineBn) || row.syllabusLine}</p>}
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
