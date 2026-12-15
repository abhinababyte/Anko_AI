import { motion } from "motion/react";
import { ToggleGroup } from "radix-ui";
import { useId } from "react";
import { cn } from "@/lib/utils";

/** Single-choice segmented control with a physics-backed sliding pill indicator. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string; lang?: string }>;
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const pillId = useId();
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn("inline-flex gap-0.5 rounded-[10px] border border-border bg-paper-2 p-0.5", className)}
    >
      {options.map((o) => {
        const active = value === o.value;
        return (
          <ToggleGroup.Item
            key={o.value}
            value={o.value}
            lang={o.lang}
            className={cn(
              "relative cursor-pointer rounded-[8px] font-semibold transition-colors duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-primary",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-[0.8rem]"
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${pillId}`}
                transition={{ type: "spring", stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-[8px] bg-paper-sheet shadow-[0_1px_2px_rgb(24_24_27/0.08),0_0_0_1px_var(--border)]"
              />
            )}
            <span className="relative z-10">{o.label}</span>
          </ToggleGroup.Item>
        );
      })}
    </ToggleGroup.Root>
  );
}
