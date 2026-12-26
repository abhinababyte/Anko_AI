import { Tabs } from "radix-ui";
import { useState, type ComponentProps } from "react";
import type { TeacherOverview } from "@/lib/types";
import { useApp } from "@/state/app-state";
import { PlanPanel } from "./plan-and-syllabus";
import { WorksheetStudio } from "./worksheet-studio";

const tab =
  "min-h-8 cursor-pointer rounded-[7px] px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-[0_1px_2px_rgb(18_26_43/0.1)] sm:text-[0.82rem]";

/** What the teacher takes into class: the plan for tomorrow and the handout that goes with it. */
export function ClassPrep({
  overview,
  overviewLoading,
  ...worksheet
}: { overview: TeacherOverview | null; overviewLoading: boolean } & ComponentProps<typeof WorksheetStudio>) {
  const { t } = useApp();
  const [view, setView] = useState("plan");
  return (
    <section
      aria-labelledby="class-prep-title"
      data-testid="class-prep"
      className="class-prep min-w-0 rounded-[14px] border border-border bg-white p-4 shadow-[var(--shadow-card)] sm:p-6"
    >
      <Tabs.Root value={view} onValueChange={setView}>
        <div className="print-hide flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h2 id="class-prep-title" className="font-editorial text-[1.28rem] leading-tight font-semibold tracking-[-0.02em]">
            {t("prepTitle")}
          </h2>
          <Tabs.List aria-label={t("prepTitle")} className="grid w-full grid-cols-2 gap-1 rounded-[9px] border border-border bg-paper-2 p-0.5 sm:w-auto">
            <Tabs.Trigger value="plan" className={tab}>
              {/* a class with no active traps gets a one-step plan */}
              {t(overview && overview.tomorrowPlan.length < 4 ? "prepPlanShort" : "prepPlanTab")}
            </Tabs.Trigger>
            <Tabs.Trigger value="worksheet" className={tab}>
              {t("prepWorksheetTab")}
            </Tabs.Trigger>
          </Tabs.List>
        </div>
        <Tabs.Content value="plan" className="mt-4 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <PlanPanel overview={overview} loading={overviewLoading} />
        </Tabs.Content>
        <Tabs.Content value="worksheet" className="mt-4 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <WorksheetStudio {...worksheet} />
        </Tabs.Content>
      </Tabs.Root>
    </section>
  );
}
