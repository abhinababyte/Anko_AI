import { ArrowRight, Check, Pause, Play, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

type TraceStageId = "saved" | "recalled" | "mastered";

interface TraceStage {
  id: TraceStageId;
  pillEn: string;
  pillBn: string;
  streak: number;
  streakLabelEn: string;
  streakLabelBn: string;
}

const STAGES: TraceStage[] = [
  {
    id: "saved",
    pillEn: "01 Saved to Memory",
    pillBn: "০১ সেভ হয়েছে",
    streak: 0,
    streakLabelEn: "Mastery streak: 0 of 2",
    streakLabelBn: "মাস্টারি স্ট্রিক: ০ / ২",
  },
  {
    id: "recalled",
    pillEn: "02 Recalled",
    pillBn: "০২ পুনরুদ্ধার",
    streak: 1,
    streakLabelEn: "Mastery streak: 1 of 2",
    streakLabelBn: "মাস্টারি স্ট্রিক: ১ / ২",
  },
  {
    id: "mastered",
    pillEn: "03 Mastered",
    pillBn: "০৩ আয়ত্ত",
    streak: 2,
    streakLabelEn: "Mastery streak: 2 of 2 · Retired",
    streakLabelBn: "মাস্টারি স্ট্রিক: ২ / ২ · রিটায়ার্ড",
  },
];

export function MemoryTraceCard({
  lang,
  activeIndex: controlledIndex,
  onStageChange,
}: {
  lang: Lang;
  activeIndex?: number;
  onStageChange?: (idx: number) => void;
}) {
  const reduce = useReducedMotion();
  const [internalIndex, setInternalIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const bn = lang === "bn";

  const activeIndex = controlledIndex ?? internalIndex;
  const setStage = (idx: number) => {
    setInternalIndex(idx);
    onStageChange?.(idx);
  };

  useEffect(() => {
    if (reduce || paused || hovered) return;
    const id = window.setInterval(() => {
      const next = (activeIndex + 1) % STAGES.length;
      setInternalIndex(next);
      onStageChange?.(next);
    }, 2400);
    return () => window.clearInterval(id);
  }, [reduce, paused, hovered, activeIndex, onStageChange]);

  const stage = STAGES[activeIndex] ?? STAGES[0];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: 0.08, ease: EASE }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Live memory trace example"
      className="w-full overflow-hidden rounded-[14px] border border-[#2A2F36] bg-[#14171A] text-[#FBF9F5] shadow-[var(--shadow-float)]"
    >
      {/* Top Bar: Title Left + Fixed-Width 3-Stage Tabs & Live/Paused Button Right */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2 sm:px-5">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full transition-colors duration-300",
              stage.id === "mastered" ? "bg-[#14B8A6]" : "bg-[#D97706]"
            )}
            aria-hidden="true"
          />
          <span className="font-mono text-[0.64rem] font-semibold tracking-[0.07em] text-[#D1D5DB] whitespace-nowrap">
            {bn ? "মেমরি ট্রেস · বীজগণিত" : "MEMORY TRACE · ALGEBRAIC IDENTITIES"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            className="grid w-full grid-cols-3 gap-0.5 rounded-[7px] border border-white/10 bg-white/[0.04] p-0.5 sm:w-[390px] sm:shrink-0"
            role="tablist"
            aria-label="Memory trace stages"
          >
            {STAGES.map((s, idx) => {
              const active = idx === activeIndex;
              const isMastered = s.id === "mastered";
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStage(idx)}
                  className={cn(
                    "w-full cursor-pointer truncate rounded-[5px] px-1.5 py-1 text-center font-mono text-[0.62rem] font-semibold whitespace-nowrap transition-all duration-300 ease-out",
                    active
                      ? isMastered
                        ? "bg-[#0B5E73] text-[#5EEAD4]"
                        : s.id === "recalled"
                          ? "bg-[#D97706]/25 text-[#FCD34D]"
                          : "bg-white/15 text-white"
                      : "text-[#9CA3AF] hover:text-white"
                  )}
                >
                  {bn ? s.pillBn : s.pillEn}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Resume stage cycling" : "Pause stage cycling"}
            className="inline-flex h-[26px] w-[74px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-[6px] border border-white/10 bg-white/[0.04] text-center font-mono text-[0.63rem] font-semibold text-[#D1D5DB] transition-colors duration-200 hover:border-white/25 hover:text-white"
          >
            {paused ? <Play className="size-2.5 shrink-0" aria-hidden="true" /> : <Pause className="size-2.5 shrink-0" aria-hidden="true" />}
            <span>{paused ? "Paused" : "Live"}</span>
          </button>
        </div>
      </div>

      {/* Card Interior: Locked Dimensions so Zero Width/Height Jumping Occurs */}
      <div className="flex flex-col justify-between gap-3 px-4 py-3 sm:px-5 lg:flex-row lg:items-center">
        <div className="min-w-0">
          {/* Single Horizontal Equation Line */}
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2 font-mono [&>*]:whitespace-nowrap text-[0.82rem] font-bold sm:gap-x-2 sm:text-[0.88rem] 2xl:text-[0.95rem]">
            <span className="shrink-0 text-[#E5E7EB]">(a - b)²</span>
            <ArrowRight className="size-3 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-[6px] border px-2 py-0.5 line-through transition-all duration-300",
                stage.id === "saved"
                  ? "border-[#EF4444]/70 bg-[#EF4444]/25 text-[#FECACA] ring-1 ring-[#EF4444]/40"
                  : "border-[#EF4444]/25 bg-[#EF4444]/10 text-[#FCA5A5]/70"
              )}
            >
              <X className="size-3 shrink-0" aria-hidden="true" />
              a² - b²
            </span>
            <ArrowRight className="size-3 shrink-0 text-[#14B8A6]" aria-hidden="true" />
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-[6px] border px-2 py-0.5 transition-all duration-300",
                stage.id === "mastered"
                  ? "border-[#14B8A6]/70 bg-[#0B5E73]/60 text-[#5EEAD4] ring-1 ring-[#14B8A6]/40"
                  : "border-[#14B8A6]/25 bg-[#0B5E73]/20 text-[#5EEAD4]/70"
              )}
            >
              <Check className="size-3 shrink-0" aria-hidden="true" />
              a² - 2ab + b²
            </span>
          </div>

          {/* Fixed-Dimension Explanation Slot (w-[410px] h-[72px]) */}
          <div className="mt-1.5 flex h-[72px] w-full max-w-[410px] shrink-0 items-center lg:w-[410px]">
            <AnimatePresence mode="wait" initial={false}>
              {stage.id === "saved" && (
                <motion.p
                  key="saved"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="text-xs leading-snug text-[#D1D5DB]"
                >
                  {bn
                    ? "রোহান ১০ ডিসে ২০২৬ তারিখে মধ্যপদ (-2ab) বাদ দিয়েছিল।"
                    : "Rohan dropped the middle term (-2ab) on 10 Dec 2026."}
                </motion.p>
              )}

              {stage.id === "recalled" && (
                <motion.div
                  key="recalled"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="flex w-full flex-col gap-0.5 rounded-[8px] border border-[#D97706]/45 bg-[#D97706]/15 px-3 py-2 text-xs"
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

              {stage.id === "mastered" && (
                <motion.p
                  key="mastered"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="text-xs leading-snug text-[#A7F3D0]"
                >
                  {bn
                    ? "টানা ২টি স্বাধীন সঠিক সমাধানের পর রিটায়ার্ড হয়েছে।"
                    : "Retired after 2 consecutive independent solves."}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Locked Mastery Status Box (w-[235px] h-[72px] shrink-0) */}
        <div className="flex h-[72px] w-full shrink-0 items-center justify-between gap-2.5 rounded-[10px] border border-white/10 bg-white/[0.04] px-3.5 py-2 lg:w-[235px]">
          <div className="min-w-0 text-left">
            <div className="font-mono text-[0.62rem] tracking-[0.06em] text-[#9CA3AF] uppercase">
              {bn ? "মাস্টারি স্ট্যাটাস" : "Mastery Status"}
            </div>
            <div
              className={cn(
                "tnum truncate font-mono text-xs font-bold transition-colors duration-300",
                stage.id === "mastered"
                  ? "text-[#5EEAD4]"
                  : stage.id === "recalled"
                    ? "text-[#FCD34D]"
                    : "text-[#E5E7EB]"
              )}
            >
              {bn ? stage.streakLabelBn : stage.streakLabelEn}
            </div>
          </div>

          <span className="inline-flex shrink-0 gap-1" aria-hidden="true">
            {[0, 1].map((dot) => (
              <span
                key={dot}
                className={cn(
                  "size-2.5 rounded-full transition-colors duration-300",
                  dot < stage.streak
                    ? stage.id === "mastered"
                      ? "bg-[#14B8A6]"
                      : "bg-[#F59E0B]"
                    : "border border-white/30 bg-transparent"
                )}
              />
            ))}
          </span>
        </div>
      </div>
    </motion.section>
  );
}
