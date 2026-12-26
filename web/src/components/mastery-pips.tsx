import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The 2-pip mastery streak (○○ → ●○ → ●●), forest green once earned. It animates whenever `value` changes;
 * `from` is for cards that first appear after the solve, so the new pip still fills in front of the student.
 */
export function MasteryPips({ value, total, from = value, className }: { value: number; total: number; from?: number; className?: string }) {
  const still = useReducedMotion();
  return (
    <span className={cn("inline-flex gap-1", className)} data-testid="mastery-pips" data-value={`${value}/${total}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="grid size-2.5 place-items-center rounded-full border-[1.5px] border-emerald">
          <motion.span
            className="size-full rounded-full bg-emerald"
            initial={{ scale: i < from ? 1 : 0 }}
            animate={{ scale: i < value ? 1 : 0 }}
            transition={still ? { duration: 0 } : { duration: 0.36, delay: i < from ? 0 : 0.12, ease: EASE }}
          />
        </span>
      ))}
    </span>
  );
}

/**
 * A trap's title with a forest-green hairline drawn through it once it retires. The line is an inline
 * background, so it crosses every line of a wrapped title in turn and sits behind the letters. It is animated
 * from JS because the rail reorders the card as it retires, and a moved element drops its CSS transition.
 */
export function RetiredTitle({ retired, drawOnMount = false, children }: { retired: boolean; drawOnMount?: boolean; children: ReactNode }) {
  const still = useReducedMotion();
  return (
    <motion.span
      className="retire-line"
      data-retired={retired}
      initial={drawOnMount ? { backgroundSize: "0% 1.5px" } : false}
      animate={{ backgroundSize: retired ? "100% 1.5px" : "0% 1.5px" }}
      transition={still ? { duration: 0 } : { duration: 0.4, delay: 0.2, ease: "easeInOut" }}
    >
      {children}
    </motion.span>
  );
}
