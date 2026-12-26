import { ArrowRight, Check, Pause, Play, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ToggleGroup } from "radix-ui";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const EASE = [0.22, 1, 0.36, 1] as const;

type TraceStageId = "saved" | "recalled" | "mastered";

interface TraceStage {
  id: TraceStageId;
  pillEn: string;
  /** phones: the full label doesn't fit a third of the card */
  pillShortEn?: string;
  pillBn: string;
  streak: number;
  streakLabelEn: string;
  streakLabelBn: string;
}

const STAGES: TraceStage[] = [
  {
    id: "saved",
    pillEn: "01 Saved to Memory",
    pillShortEn: "01 Saved",
    pillBn: "০১ সেভ হয়েছে",
    streak: 0,
    streakLabelEn: "0 of 2",
    streakLabelBn: "০ / ২",
  },
  {
    id: "recalled",
    pillEn: "02 Recalled",
    pillBn: "০২ পুনরুদ্ধার",
    streak: 1,
    streakLabelEn: "1 of 2",
    streakLabelBn: "১ / ২",
  },
  {
    id: "mastered",
    pillEn: "03 Mastered",
    pillBn: "০৩ আয়ত্ত",
    streak: 2,
    streakLabelEn: "2 of 2 · Retired",
    streakLabelBn: "২ / ২ · রিটায়ার্ড",
  },
];

/** The login hero: one real mistake saved, recalled and retired, next to the same student without memory. */
export function MemoryTraceCard({
  lang,
  activeIndex,
  onStageChange: setStage,
  withMemory,
  onMemoryChange: setWithMemory,
}: {
  lang: Lang;
  /** stage and mode live in the login page, which shows the same step in the polyhedron */
  activeIndex: number;
  onStageChange: Dispatch<SetStateAction<number>>;
  /** false = the stateless baseline: stages lock, and the same slots show the repeated mistake */
  withMemory: boolean;
  onMemoryChange: (on: boolean) => void;
}) {
  const { t } = useApp();
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const bn = lang === "bn";


  useEffect(() => {
    if (reduce || paused || hovered || !withMemory) return;
    const id = window.setInterval(() => setStage((i) => (i + 1) % STAGES.length), 2400);
    return () => window.clearInterval(id);
  }, [reduce, paused, hovered, withMemory, setStage]);

  const stage = STAGES[activeIndex] ?? STAGES[0];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: 0.08, ease: EASE }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Live memory trace example"
      data-memory={withMemory ? "on" : "off"}
      className="relative w-full overflow-hidden rounded-[18px] border border-[#26334D] bg-chalkboard text-[#F7F5F0] shadow-[var(--shadow-float)]"
    >
      {/* Top Bar: Title Left + Fixed-Width 3-Stage Tabs & Live/Paused Button Right */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border-b border-white/10 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full transition-colors duration-300",
              !withMemory ? "bg-[#E5566A]" : stage.id === "mastered" ? "bg-[#4ADE80]" : "bg-[#C96A0B]"
            )}
            aria-hidden="true"
          />
          <span className="font-mono text-[0.7rem] font-semibold tracking-[0.06em] text-[#E2DDD3] whitespace-nowrap">
            {bn ? "মেমরি ট্রেস · বীজগণিত" : "MEMORY TRACE · ALGEBRAIC IDENTITIES"}
          </span>
        </div>


        <ToggleGroup.Root
          type="single"
          value={withMemory ? "on" : "off"}
          onValueChange={(v) => v && setWithMemory(v === "on")}
          aria-label={t("traceModeLabel")}
          className="inline-flex shrink-0 gap-0.5 rounded-[9px] border border-white/15 bg-white/[0.04] p-0.5"
        >
          {(["on", "off"] as const).map((mode) => {
            const active = withMemory === (mode === "on");
            return (
              <ToggleGroup.Item
                key={mode}
                value={mode}
                className={cn(
                  "cursor-pointer rounded-[7px] px-3 py-1 text-[0.76rem] leading-[1.25] font-bold whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#1A93DF]",
                  active
                    ? mode === "on"
                      ? "bg-[#0E5A6D] text-white"
                      : "bg-[#9F1239] text-[#FFE4E6]"
                    : "text-[#B9B3A6] hover:text-white"
                )}
              >
                {t(mode === "on" ? "traceWithMemory" : "traceWithoutMemory")}
              </ToggleGroup.Item>
            );
          })}
        </ToggleGroup.Root>

        <div className={cn("flex w-full items-center gap-1.5 transition-opacity duration-300", !withMemory && "opacity-40")}>
          <div
            className="grid min-w-0 flex-1 grid-cols-3 gap-0.5 rounded-[8px] border border-white/10 bg-white/[0.04] p-0.5"
            role="tablist"
            aria-label="Memory trace stages"
          >
            {STAGES.map((s, idx) => {
              const active = withMemory && idx === activeIndex;
              const isMastered = s.id === "mastered";
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={!withMemory}
                  onClick={() => setStage(idx)}
                  className={cn(
                    "w-full cursor-pointer rounded-[6px] px-0.5 py-1 text-center sm:px-1.5 disabled:pointer-events-none font-mono text-[0.62rem] sm:text-[0.72rem] font-semibold whitespace-nowrap transition-all duration-300 ease-out",
                    active
                      ? isMastered
                        ? "bg-[#2F6B4F] text-[#BBF7D0]"
                        : s.id === "recalled"
                          ? "bg-[#C96A0B]/25 text-[#FCD34D]"
                          : "bg-white/15 text-white"
                      : "text-[#B9B3A6] hover:text-white"
                  )}
                >
                  {bn ? (
                    s.pillBn
                  ) : s.pillShortEn ? (
                    <>
                      <span className="sm:hidden">{s.pillShortEn}</span>
                      <span className="hidden sm:inline">{s.pillEn}</span>
                    </>
                  ) : (
                    s.pillEn
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            disabled={!withMemory}
            aria-label={paused ? "Resume stage cycling" : "Pause stage cycling"}
            className="disabled:pointer-events-none inline-flex h-7 w-[74px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-[6px] border border-white/10 bg-white/[0.04] text-center font-mono text-[0.63rem] font-semibold text-[#E2DDD3] transition-colors duration-200 hover:border-white/25 hover:text-white"
          >
            {paused || !withMemory ? <Play className="size-2.5 shrink-0" aria-hidden="true" /> : <Pause className="size-2.5 shrink-0" aria-hidden="true" />}
            <span>{paused || !withMemory ? "Paused" : "Live"}</span>
          </button>
        </div>
      </div>

      {/* Card Interior: Locked Dimensions so Zero Width/Height Jumping Occurs */}
      <div className="px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          {/* Equation line. Both modes share one grid cell, so switching never changes the row height */}
          <div className="grid font-mono text-[0.86rem] font-bold sm:text-[1.05rem] xl:text-[1.12rem] 2xl:text-[1.3rem]">
            <div
              aria-hidden={!withMemory}
              className={cn(
                "flex flex-wrap items-center gap-x-1.5 gap-y-2 transition-opacity duration-300 [grid-area:1/1] sm:gap-x-2 [&>*]:whitespace-nowrap",
                !withMemory && "invisible opacity-0"
              )}
            >
              <span className="shrink-0 text-[#F7F5F0]">(a - b)²</span>
              <ArrowRight className="size-3 shrink-0 text-[#B9B3A6]" aria-hidden="true" />
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-[6px] border px-2 py-0.5 line-through transition-all duration-300",
                  stage.id === "saved"
                    ? "border-[#E5566A]/70 bg-[#E5566A]/25 text-[#FECACA] ring-1 ring-[#E5566A]/40"
                    : "border-[#E5566A]/25 bg-[#E5566A]/10 text-[#FCA5A5]/70"
                )}
              >
                <X className="size-3 shrink-0" aria-hidden="true" />
                a² - b²
              </span>
              <ArrowRight className="size-3 shrink-0 text-[#4ADE80]" aria-hidden="true" />
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-[6px] border px-2 py-0.5 transition-all duration-300",
                  stage.id === "mastered"
                    ? "border-[#4ADE80]/70 bg-[#2F6B4F]/60 text-[#BBF7D0] ring-1 ring-[#4ADE80]/40"
                    : "border-[#4ADE80]/25 bg-[#2F6B4F]/20 text-[#BBF7D0]/70"
                )}
              >
                <Check className="size-3 shrink-0" aria-hidden="true" />
                a² - 2ab + b²
              </span>
            </div>
            <div
              aria-hidden={withMemory}
              className={cn(
                "flex flex-wrap content-start items-center gap-x-1.5 gap-y-2 transition-opacity duration-300 [grid-area:1/1] sm:gap-x-2 [&>*]:whitespace-nowrap",
                withMemory && "invisible opacity-0"
              )}
            >
              <span className="shrink-0 text-[#F7F5F0]">(a - b)²</span>
              <ArrowRight className="size-3 shrink-0 text-[#B9B3A6]" aria-hidden="true" />
              <span className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#E5566A]/70 bg-[#E5566A]/25 px-2 py-0.5 text-[#FECDD3] ring-1 ring-[#E5566A]/40">
                <X className="size-3 shrink-0" aria-hidden="true" />
                a² - b²
              </span>
              <span className="shrink-0 text-[#FDA4AF]">{t("traceRepeated")}</span>
            </div>
          </div>

        </div>

        <div className="mt-3 flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
          {/* Fixed-height explanation slot */}
          <div className="flex h-[66px] w-full min-w-0 max-w-[440px] items-center xl:h-[60px]">
            <AnimatePresence mode="wait" initial={false}>
              {!withMemory && (
                <motion.p
                  key="without-memory"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="text-xs leading-snug text-[#FECDD3]"
                >
                  {t("traceOffExplain")}
                </motion.p>
              )}

              {withMemory && stage.id === "saved" && (
                <motion.p
                  key="saved"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="text-xs leading-snug text-[#E2DDD3]"
                >
                  {bn
                    ? "রোহান ১০ ডিসে ২০২৬ তারিখে মধ্যপদ (-2ab) বাদ দিয়েছিল।"
                    : "Rohan dropped the middle term (-2ab) on 10 Dec 2026."}
                </motion.p>
              )}

              {withMemory && stage.id === "recalled" && (
                <motion.div
                  key="recalled"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="flex w-full flex-col gap-0.5 rounded-[8px] border border-[#C96A0B]/45 bg-[#C96A0B]/15 px-3 py-1.5 text-xs"
                >
                  <span className="inline-flex items-center gap-1 font-bold text-[#FCD34D]">
                    <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                    {bn ? "এই প্রশ্নটা কেন?" : "Why this problem?"}
                  </span>
                  <span className="text-[#FDE68A]">
                    {bn
                      ? "(x - 3)² তৈরি হয়েছে ঠিক -2ab ধাপটি যাচাই করতে।"
                      : "(x - 3)² generated to target the exact -2ab trap."}
                  </span>
                </motion.div>
              )}

              {withMemory && stage.id === "mastered" && (
                <motion.p
                  key="mastered"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="text-xs leading-snug text-[#BBF7D0]"
                >
                  {bn
                    ? "টানা ২টি স্বাধীন সঠিক সমাধানের পর রিটায়ার্ড হয়েছে।"
                    : "Retired after 2 consecutive independent solves."}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Locked mastery meter */}
          <div className="flex h-[60px] w-full shrink-0 items-center justify-between gap-2.5 rounded-[12px] border border-white/10 bg-white/[0.04] px-4 py-1 lg:w-[250px]">
          <div className="min-w-0 text-left">
            <div className="font-mono text-[0.62rem] tracking-[0.06em] text-[#B9B3A6] uppercase">
              {!withMemory ? t("traceWithoutMemory") : bn ? "মাস্টারি স্ট্যাটাস" : "Mastery Streak"}
            </div>
            <div
              className={cn(
                "tnum font-mono text-sm font-bold whitespace-nowrap transition-colors duration-300",
                !withMemory
                  ? "text-[#FDA4AF]"
                  : stage.id === "mastered"
                    ? "text-[#BBF7D0]"
                    : stage.id === "recalled"
                      ? "text-[#FCD34D]"
                      : "text-[#F7F5F0]"
              )}
            >
              {!withMemory ? t("traceOffStatus") : bn ? stage.streakLabelBn : stage.streakLabelEn}
            </div>
            {!withMemory && <div className="text-[0.62rem] leading-tight whitespace-nowrap text-[#B9B3A6]">{t("traceOffStatusNote")}</div>}
          </div>

          <span className="inline-flex shrink-0 gap-1" aria-hidden="true">
            {[0, 1].map((dot) => (
              <span
                key={dot}
                className={cn(
                  "size-3.5 rounded-full transition-colors duration-300",
                  !withMemory
                    ? "border border-[#E5566A]/60 bg-transparent"
                    : dot < stage.streak
                      ? stage.id === "mastered"
                        ? "bg-[#4ADE80]"
                        : "bg-[#FCD34D]"
                      : "border border-white/30 bg-transparent"
                )}
              />
            ))}
          </span>
        </div>
        </div>
      </div>
    </motion.section>
  );
}
