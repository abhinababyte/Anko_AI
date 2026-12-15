import { Check } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type StepState = "done" | "active" | "";
export interface StepStates {
  save: StepState;
  return: StepState;
  retrieve: StepState;
  master: StepState;
}

const STEPS = [
  { key: "save", title: "Save" },
  { key: "return", title: "Return" },
  { key: "retrieve", title: "Recall" },
  { key: "master", title: "Retire" },
] as const;

const spring = { type: "spring", stiffness: 380, damping: 32 } as const;

/** Compact 1-line 4-step walkthrough bar at the top of the Student Studio. */
export function DemoRibbon({
  steps,
  isArjun,
  trapHint,
  onFillWrong,
  onAdvance,
  onFillRight,
  onReset,
  busy,
}: {
  steps: StepStates;
  isArjun: boolean;
  trapHint?: string;
  onFillWrong: () => void;
  onAdvance: () => void;
  onFillRight: () => void;
  onReset: () => void;
  busy: boolean;
}) {
  const states = STEPS.map((s) => steps[s.key]);

  return (
    <section
      className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-line-2 bg-paper-2 px-3 py-1.5 sm:px-3.5"
      aria-label="4-step walkthrough"
    >
      {/* Inline 4-step progress */}
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-1.5" aria-label="Demo progress">
        {STEPS.map((s, i) => {
          const state = states[i];
          return (
            <li key={s.key} className="flex items-center gap-1.5" aria-current={state === "active" ? "step" : undefined}>
              <span
                className={cn(
                  "tnum relative grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[0.65rem] font-bold transition-colors",
                  state === "done" && "border-primary bg-primary text-white",
                  state === "active" && "border-amber bg-amber text-white",
                  state === "" && "border-line-2 bg-white text-muted-foreground"
                )}
              >
                {state === "active" && (
                  <motion.span layoutId="active-step-ring" transition={spring} className="absolute -inset-1 rounded-full border border-amber/40" />
                )}
                {state === "done" ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-xs font-semibold",
                  state === "active" ? "text-terra" : state === "done" ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {s.title}
              </span>
              {i < STEPS.length - 1 && <span aria-hidden="true" className="text-xs text-line-2">→</span>}
            </li>
          );
        })}
      </ol>

      {/* Compact Demo Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Button variant="outline" size="xs" className="h-7 bg-white px-2.5 text-[0.74rem]" onClick={onFillWrong} disabled={busy}>
          {isArjun ? "1. Wrong (2/5)" : `1. Trap${trapHint ? ` (${trapHint})` : ""}`}
        </Button>
        <Button variant="outline" size="xs" className="h-7 bg-white px-2.5 text-[0.74rem]" onClick={onAdvance} disabled={busy}>
          2. +3 Days
        </Button>
        <Button variant="outline" size="xs" className="h-7 bg-white px-2.5 text-[0.74rem]" onClick={onFillRight} disabled={busy}>
          3. Correct
        </Button>
        <Button variant="link" size="xs" className="h-7 px-2 text-[0.74rem] text-muted-foreground" onClick={onReset} disabled={busy}>
          Reset
        </Button>
      </div>
    </section>
  );
}
