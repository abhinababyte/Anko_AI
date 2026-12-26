import { ArrowRight, Check, Pause, Play, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { TiltCard } from "@/components/tilt-card";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";

const SPRING = { type: "spring", stiffness: 420, damping: 32 } as const;

interface StripStage {
  id: "trap" | "recall" | "fix";
  step: string;
  labelEn: string;
  labelBn: string;
  detailEn: string;
  detailBn: string;
}

const STAGES: StripStage[] = [
  {
    id: "trap",
    step: "01",
    labelEn: "Past Trap",
    labelBn: "পুরোনো ভুল",
    detailEn: "Missed the middle -2ab term",
    detailBn: "মধ্যপদ -2ab বাদ পড়েছিল",
  },
  {
    id: "recall",
    step: "02",
    labelEn: "Recalled 3 Days Later",
    labelBn: "৩ দিন পর পুনরুদ্ধার",
    detailEn: "Fresh numbers (x - 3)² target that exact slip",
    detailBn: "নতুন সংখ্যা (x - 3)² দিয়ে সেই ধাপ যাচাই",
  },
  {
    id: "fix",
    step: "03",
    labelEn: "Targeted Fix",
    labelBn: "নিখুঁত সমাধান",
    detailEn: "Retired automatically after 2 right solves",
    detailBn: "টানা ২ সঠিক উত্তরে রিটায়ার্ড",
  },
];

/**
 * Full-width horizontal Interactive 3-Stage Memory Strip on strictly light Swiss paper (#FFFFFF).
 * Replaces dark cards and miniature 3D thumbnails with scannable Mistake -> Recall -> Mastery progression.
 */
export function InteractiveMemoryStrip({ lang }: { lang: Lang }) {
  const reduce = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (reduce || paused || hovered) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STAGES.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [reduce, paused, hovered]);

  const bn = lang === "bn";

  return (
    <TiltCard maxTilt={2.2} scale={1.005} className="w-full rounded-[14px]">
      <section
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        aria-label="How mistake-driven memory works"
        className="w-full overflow-hidden rounded-[14px] border border-border bg-white shadow-[var(--shadow-card)]"
      >
        {/* Subtle Swiss marginalia strip bar */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-paper-2/55 px-4 py-1.5">
          <div className="flex items-center gap-2">
            <span className="marginalia">01 / ADAPTIVE LOOP</span>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              · {bn ? "প্রতিটি ভুল থেকে শেখা" : "Algebraic Identities · Rohan's Memory"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Resume loop animation" : "Pause loop animation"}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-border bg-white px-2 py-0.5 text-[0.68rem] font-semibold text-ink-2 transition-colors hover:border-line-2 hover:text-foreground active:scale-[0.98]"
          >
            {paused ? <Play className="size-2.5" aria-hidden="true" /> : <Pause className="size-2.5" aria-hidden="true" />}
            {paused ? "Play" : "Live"}
          </button>
        </div>

        {/* 3 Horizontal Interconnected Stages */}
        <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {STAGES.map((stage, i) => {
            const active = i === activeIndex;
            const isFix = stage.id === "fix";
            return (
              <div
                key={stage.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveIndex(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(i);
                  }
                }}
                aria-pressed={active}
                className={cn(
                  "relative cursor-pointer px-4 py-3 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring",
                  active ? (isFix ? "bg-emerald-tint/55" : "bg-amber-tint/65") : "bg-white hover:bg-paper"
                )}
              >
                {active && (
                  <motion.div
                    layoutId="strip-active-rule"
                    transition={SPRING}
                    className={cn("absolute inset-x-0 top-0 h-[2px]", isFix ? "bg-emerald" : "bg-amber-fill")}
                  />
                )}

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "tnum font-mono text-[0.68rem] font-bold tracking-[0.06em]",
                      active ? (isFix ? "text-emerald" : "text-terra") : "text-muted-foreground"
                    )}
                  >
                    {stage.step} {bn ? stage.labelBn : stage.labelEn}
                  </span>
                  {i < STAGES.length - 1 && (
                    <ArrowRight
                      className={cn(
                        "hidden size-3.5 shrink-0 transition-transform md:inline-block",
                        active ? "translate-x-0.5 text-amber" : "text-faint"
                      )}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Crisp Math Specimen Line */}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[0.8rem] font-bold">
                  {stage.id === "trap" && (
                    <>
                      <span className="text-ink-2">(a - b)² →</span>
                      <span className="inline-flex items-center gap-1 rounded-[5px] border border-danger-line bg-danger-tint px-1.5 py-0.5 text-destructive line-through">
                        <X className="size-3 shrink-0" aria-hidden="true" />
                        a² - b²
                      </span>
                    </>
                  )}
                  {stage.id === "recall" && (
                    <>
                      <span className="rounded-[5px] border border-amber-line bg-white px-2 py-0.5 text-foreground">(x - 3)²</span>
                      <ArrowRight className="size-3 text-amber" aria-hidden="true" />
                      <span className="font-sans text-[0.73rem] font-semibold text-terra">
                        {bn ? "মধ্যপদ লক্ষ্য" : "Targets middle step"}
                      </span>
                    </>
                  )}
                  {stage.id === "fix" && (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-[5px] border border-emerald-line bg-white px-2 py-0.5 text-emerald">
                        <Check className="size-3 shrink-0" aria-hidden="true" />
                        a² - 2ab + b²
                      </span>
                      <span className="font-sans text-[0.72rem] font-semibold text-emerald">2/2</span>
                    </>
                  )}
                </div>

                <p className="mt-1 text-xs leading-snug text-ink-2">{bn ? stage.detailBn : stage.detailEn}</p>
              </div>
            );
          })}
        </div>
      </section>
    </TiltCard>
  );
}
