import { Check, Compass, RotateCcw } from "lucide-react";
import { Popover } from "radix-ui";

import { localDigits } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import { cn } from "@/lib/utils";
import { useApp, type StudentStepperBridge } from "@/state/app-state";

export type StepState = "done" | "active" | "";
export type StepStates = StudentStepperBridge["steps"];

const STEPS = [
  { key: "save", label: "stepSave", desc: "stepSaveDesc" },
  { key: "return", label: "stepReturn", desc: "stepReturnDesc" },
  { key: "retrieve", label: "stepRecall", desc: "stepRecallDesc" },
  { key: "master", label: "stepRetire", desc: "stepRetireDesc" },
] as const;

/** The guided demo (save → return → recall → retire, plus reset) behind one header button. */
export function DemoTour({ stepper }: { stepper: StudentStepperBridge }) {
  const { t, lang, demoTourOpen: open, setDemoTourOpen: setOpen } = useApp();
  const done = STEPS.filter((s) => stepper.steps[s.key] === "done").length;
  const action = {
    save: stepper.onFillWrong,
    return: stepper.onAdvance,
    retrieve: stepper.onRecall,
    master: stepper.onFillRight,
  };
  /** Close first: every step changes the sheet behind this panel. */
  const run = (act: () => void) => {
    setOpen(false);
    act();
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          data-testid="demo-tour"
          aria-label={`${t("tour")} · ${fill(t("tourProgress"), { n: localDigits(done, lang) })}`}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-line-2 bg-white px-2 text-xs font-semibold text-foreground transition-colors hover:border-ink-2 hover:bg-paper-2 focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:border-primary data-[state=open]:bg-cobalt-tint sm:px-2.5"
        >
          <Compass className="size-3.5 text-primary" aria-hidden="true" />
          <span className="hidden lg:inline">{t("tour")}</span>
          <span className="tnum hidden font-mono text-[0.7rem] text-emerald sm:inline" aria-hidden="true">
            {localDigits(done, lang)}/{localDigits(4, lang)}
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-label={t("tourTitle")}
          data-testid="demo-tour-panel"
          className="z-40 w-[min(360px,calc(100vw-1.5rem))] rounded-[14px] border border-line-2 bg-white p-4 shadow-[var(--shadow-float)] outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <h2 className="font-editorial text-base leading-snug font-semibold">{t("tourTitle")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("tourHint")}</p>
          <ol className="mt-3 flex flex-col gap-1.5">
            {STEPS.map((s, i) => {
              const state = stepper.steps[s.key];
              const answer = stepper.isArjun ? "2/5" : (stepper.trapHint ?? "…");
              return (
                <li key={s.key} aria-current={state === "active" ? "step" : undefined}>
                  <button
                    type="button"
                    disabled={stepper.busy}
                    data-step={s.key}
                    data-state={state || "todo"}
                    onClick={() => run(action[s.key])}
                    className={cn(
                      "flex w-full cursor-pointer items-start gap-2.5 rounded-[10px] border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-60",
                      state === "active" ? "border-amber-line bg-amber-tint" : "border-border bg-white hover:border-line-2 hover:bg-paper"
                    )}
                  >
                    <span
                      className={cn(
                        "tnum mt-0.5 grid size-5 shrink-0 place-items-center rounded-full font-mono text-[0.68rem] font-bold",
                        state === "done" ? "bg-emerald text-white" : state === "active" ? "bg-amber text-white" : "bg-paper-2 text-muted-foreground"
                      )}
                    >
                      {state === "done" ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : localDigits(i + 1, lang)}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{t(s.label)}</span>
                      <span className="block text-xs leading-snug text-muted-foreground [overflow-wrap:anywhere]">{fill(t(s.desc), { answer })}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            disabled={stepper.busy}
            data-step="reset"
            onClick={() => run(stepper.onReset)}
            className="mt-3 flex w-full cursor-pointer items-center gap-2 border-t border-border pt-3 text-left text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
          >
            <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-foreground">{t("stepReset")}</strong> · {t("stepResetDesc")}
            </span>
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
