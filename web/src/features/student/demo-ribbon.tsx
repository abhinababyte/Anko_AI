import { Check } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/state/app-state";
import { cn } from "@/lib/utils";

export type StepState = "done" | "active" | "";
export interface StepStates {
  save: StepState;
  return: StepState;
  retrieve: StepState;
  master: StepState;
}

const STEPS = [
  { key: "save", title: "Save", sub: "Mistake + literal reasoning →", code: "remember()" },
  { key: "return", title: "Return", sub: "Days later, a new session", code: "" },
  { key: "retrieve", title: "Retrieve", sub: "targets the trap", code: "briefing()", codeFirst: true },
  { key: "master", title: "Retire", sub: "2/2 right →", code: "correct()" },
] as const;

const spring = { type: "spring", stiffness: 380, damping: 32 } as const;

export function DemoRibbon({
  steps,
  onFillWrong,
  onAdvance,
  onFillRight,
  onReset,
  busy,
}: {
  steps: StepStates;
  onFillWrong: () => void;
  onAdvance: () => void;
  onFillRight: () => void;
  onReset: () => void;
  busy: boolean;
}) {
  const { t } = useApp();
  const states = STEPS.map((s) => steps[s.key]);
  const lastDone = states.lastIndexOf("done");
  const progress = Math.max(0, lastDone) / (STEPS.length - 1);

  return (
    <section className="mb-6 rounded-[14px] border bg-card px-5 pt-5 pb-2 sm:px-6" aria-labelledby="demo-title">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-[1_1_340px]">
          <div className="eyebrow mb-1 text-terra">Live demo · Geniffy memory loop</div>
          <h2 id="demo-title" className="text-[1.15rem] font-bold tracking-[-0.015em]">
            {t("demoTitle")}
          </h2>
          <p className="mt-0.5 max-w-[70ch] text-sm text-muted-foreground">{t("demoSubtitle")}</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button variant="outline" size="sm" className="flex-auto bg-white sm:flex-none" onClick={onFillWrong} disabled={busy}>
            1. Fill Wrong Attempt (2/5)
          </Button>
          <Button variant="outline" size="sm" className="flex-auto bg-white sm:flex-none" onClick={onAdvance} disabled={busy}>
            2. Return +3 Days
          </Button>
          <Button variant="outline" size="sm" className="flex-auto bg-white sm:flex-none" onClick={onFillRight} disabled={busy}>
            3. Fill Correct Reasoning
          </Button>
          <Button variant="link" size="sm" className="text-muted-foreground" onClick={onReset} disabled={busy}>
            Reset Test Cohort
          </Button>
        </div>
      </div>

      <ol className="relative mt-5 grid grid-cols-2 gap-y-1 md:grid-cols-4" aria-label="Demo progress">
        {/* continuous track behind the nodes (desktop) */}
        <div aria-hidden="true" className="absolute top-[13px] right-[calc(25%-14px)] left-[14px] hidden h-0.5 rounded-full bg-line-2 md:block">
          <motion.div
            className="h-full origin-left rounded-full bg-emerald"
            initial={false}
            animate={{ scaleX: lastDone < 0 ? 0 : progress }}
            transition={{ type: "spring", stiffness: 120, damping: 22 }}
          />
        </div>
        {STEPS.map((s, i) => {
          const state = states[i];
          return (
            <li key={s.key} className="relative flex min-w-0 flex-col gap-2.5 pr-4 pb-4" aria-current={state === "active" ? "step" : undefined}>
              <span
                className={cn(
                  "tnum relative z-10 grid size-7 place-items-center rounded-full border-[1.5px] text-xs font-bold transition-colors duration-300",
                  state === "done" && "border-emerald bg-emerald text-white",
                  state === "active" && "border-primary bg-primary text-white",
                  state === "" && "border-line-2 bg-card text-muted-foreground"
                )}
              >
                {state === "active" && (
                  <motion.span layoutId="active-step-ring" transition={spring} className="absolute -inset-1.5 rounded-full border-2 border-primary/25" />
                )}
                {state === "done" ? (
                  <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>
                    <Check className="size-3.5" strokeWidth={3} />
                  </motion.span>
                ) : (
                  i + 1
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-px">
                <b className={cn("flex items-center gap-1.5 text-sm font-bold", state === "active" ? "text-cobalt-ink" : state === "done" ? "text-foreground" : "text-ink-2")}>
                  {s.title}
                  {state === "active" && <span className="rounded-full bg-cobalt-tint px-1.5 text-[0.65rem] font-bold tracking-wide text-primary">now</span>}
                </b>
                <small className="hidden text-xs leading-snug text-muted-foreground sm:block">
                  {"codeFirst" in s && s.codeFirst && <code className="mr-1 rounded bg-paper-2 px-1 font-mono text-[0.7rem]">{s.code}</code>}
                  {s.sub}
                  {!("codeFirst" in s) && s.code && <code className="ml-1 rounded bg-paper-2 px-1 font-mono text-[0.7rem]">{s.code}</code>}
                </small>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
