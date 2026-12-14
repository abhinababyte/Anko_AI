import { ToggleGroup } from "radix-ui";
import { cn } from "@/lib/utils";

/** Single-choice segmented control (Radix ToggleGroup: roving focus + arrow keys built in). */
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
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn("inline-flex gap-0.5 rounded-[9px] bg-paper-2 p-0.5", className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          lang={o.lang}
          className={cn(
            "cursor-pointer rounded-[7px] font-semibold text-muted-foreground transition-[color,background-color,box-shadow] duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary data-[state=on]:bg-white data-[state=on]:text-foreground data-[state=on]:shadow-[0_1px_2px_rgb(28_34_48/0.06),0_0_0_1px_var(--border)]",
            size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-[0.8rem]"
          )}
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
