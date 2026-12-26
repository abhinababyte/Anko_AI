import NumberFlow from "@number-flow/react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/skeleton";
import { TiltCard } from "@/components/tilt-card";
import { fill } from "@/lib/humanize";
import type { TeacherOverview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export function KpiStrip({ overview, loading }: { overview: TeacherOverview | null; loading: boolean }) {
  const { t, lang, geniffy } = useApp();
  const m = overview?.metrics;
  const s = overview?.syllabus;
  const syllabusTitle = !s
    ? "–"
    : s.loaded
      ? fill(t("kpiSynced"), { n: s.sourceCount })
      : s.groundedIn === "subject_syllabus_summary"
        ? t("kpiSubject")
        : t(s.groundedIn === "local_syllabus_file" ? "kpiLocal" : "kpiNotLoaded");
  const syllabusSub = !s
    ? ""
    : s.lastUpload
      ? fill(t(s.lastUpload.reused ? "kpiReused" : "kpiUploaded"), { file: s.lastUpload.filename })
      : s.loaded
        ? t("kpiInMemory")
        : geniffy?.configured
          ? t("kpiReady")
          : t(s.groundedIn === "subject_syllabus_summary" ? "kpiOfficial" : "kpiLocalSub");

  if (!overview && loading) {
    return (
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label={t("kpiLoading")}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2 rounded-[12px] border border-border bg-white p-4">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3.5 w-36" />
          </div>
        ))}
      </div>
    );
  }

  const total = m?.totalStudents || 1;
  const activeRatio = m ? Math.round((m.studentsWithActiveTraps / total) * 100) : 0;
  const topTrapRatio = m?.topTrap ? Math.round((m.topTrap.activeStudents / total) * 100) : 0;
  const podRatio = m ? Math.min(100, Math.round((m.activePods / 6) * 100)) : 0;
  const syllabusRatio = s?.loaded ? 100 : s?.groundedIn === "subject_syllabus_summary" || s?.groundedIn === "local_syllabus_file" ? 65 : 15;

  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-live="polite">
      <KpiCard index="01" label={t("kpiStudents")} sub={m ? fill(t("kpiStudentsSub"), { active: m.studentsWithActiveTraps, mastered: m.masteredCount }) : ""} progress={activeRatio} accent="ink">
        {m ? <NumberFlow value={m.totalStudents} /> : "–"}
      </KpiCard>
      <KpiCard index="02" label={t("kpiTraps")} sub={t("kpiTrapsSub")} progress={podRatio} accent="amber">
        {m ? <NumberFlow value={m.activePods} /> : "–"}
      </KpiCard>
      <KpiCard
        index="03"
        label={t("kpiCommon")}
        sub={m?.topTrap ? fill(t(m.topTrap.activeStudents === 1 ? "kpiStuckOne" : "kpiStuckMany"), { n: m.topTrap.activeStudents }) : ""}
        small
        progress={topTrapRatio}
        accent="amber"
      >
        {m?.topTrap ? (lang === "bn" ? m.topTrap.titleBn : m.topTrap.titleEn) : m ? t("kpiNone") : "–"}
      </KpiCard>
      <KpiCard index="04" label={t("kpiSyllabus")} sub={syllabusSub} small progress={syllabusRatio} accent="teal">
        {syllabusTitle}
      </KpiCard>
    </div>
  );
}

function KpiCard({
  index,
  label,
  sub,
  children,
  small,
  progress = 0,
  accent = "ink",
}: {
  index: string;
  label: string;
  sub: string;
  children: ReactNode;
  small?: boolean;
  progress?: number;
  accent?: "ink" | "amber" | "teal";
}) {
  const topBorder = {
    ink: "border-t-foreground",
    amber: "border-t-amber",
    teal: "border-t-primary",
  }[accent];
  const barFill = {
    ink: "bg-foreground",
    amber: "bg-amber-fill",
    teal: "bg-primary",
  }[accent];

  return (
    <TiltCard maxTilt={2.6} scale={1.007} className="h-full rounded-[12px]">
      <div
        className={cn(
          "flex h-full min-w-0 flex-col justify-between gap-1.5 rounded-[12px] border border-border border-t-2 bg-white px-4 py-3.5 shadow-[var(--shadow-card)]",
          topBorder
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground">{label}</span>
          <span className="marginalia">{index}</span>
        </div>

        <strong
          className={cn(
            "tnum font-editorial [overflow-wrap:anywhere]",
            small
              ? "mt-0.5 text-base leading-snug font-semibold sm:text-[1.08rem]"
              : "text-[2.1rem] leading-none font-semibold tracking-[-0.03em]",
            accent === "amber" && "text-terra",
            accent === "teal" && "text-primary",
            accent === "ink" && "text-foreground"
          )}
        >
          {children}
        </strong>

        <div className="space-y-1.5">
          <span className="block text-xs text-muted-foreground">{sub}</span>
          <div className="h-1 w-full overflow-hidden rounded-full bg-paper-2" aria-hidden="true">
            <div className={cn("h-full rounded-full transition-all duration-500", barFill)} style={{ width: `${Math.max(4, Math.min(100, progress))}%` }} />
          </div>
        </div>
      </div>
    </TiltCard>
  );
}
