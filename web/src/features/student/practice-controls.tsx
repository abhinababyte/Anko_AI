/** Controls shared by single-question practice (tutor-card) and the Mini-Mock. */
import { Switch } from "@/components/ui/switch";
import type { Confidence, QuestionOption } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

/** Is this option the current answer? (its value, or its letter as typed / filled by the demo stepper) */
function optionSelected(opt: QuestionOption, answer: string): boolean {
  const a = answer
    .trim()
    .toLowerCase()
    .replace(/^option\s*/, "")
    .replace(/^[([]\s*([a-d])\s*[)\]]$/, "$1")
    .replace(/^([a-d])[).]$/, "$1");
  if (!a) return false;
  return a === opt.value.trim().toLowerCase() || a === opt.label.toLowerCase();
}

/** Clickable A / B / C / D options. */
export function McqOptions({
  options,
  answer,
  onSelect,
  disabled,
}: {
  options: QuestionOption[];
  answer: string;
  onSelect: (value: string) => void;
  disabled: boolean;
}) {
  const { lang } = useApp();
  return (
    <div role="radiogroup" aria-label="Answer options" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
      {options.map((opt) => {
        const on = optionSelected(opt, answer);
        return (
          <button
            key={opt.label}
            type="button"
            role="radio"
            aria-checked={on}
            data-option={opt.label}
            disabled={disabled}
            onClick={() => onSelect(opt.value)}
            className={cn(
              "flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-[10px] border px-3 py-2 text-left text-sm transition-[border-color,background-color,box-shadow] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60",
              on
                ? "border-primary bg-cobalt-tint text-primary shadow-[0_0_0_1px_var(--primary)]"
                : "border-border bg-white text-foreground hover:border-ink-2/60"
            )}
          >
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full border font-mono text-xs font-bold",
                on ? "border-primary bg-primary text-white" : "border-line-2 bg-paper text-ink-2"
              )}
            >
              {opt.label}
            </span>
            <span className="min-w-0 pt-0.5 leading-snug [overflow-wrap:anywhere]" lang={lang === "bn" ? "bn" : undefined}>
              {lang === "bn" ? opt.textBn : opt.textEn}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Optional self-rating. Pressing the chosen pill again clears it; submitting never requires it. */
export function ConfidenceToggle({
  value,
  onChange,
  disabled,
  compact,
}: {
  value: Confidence | null;
  onChange: (v: Confidence | null) => void;
  disabled: boolean;
  /** small pills for the exam sheet's writing box */
  compact?: boolean;
}) {
  const { t } = useApp();
  return (
    <div role="group" aria-label={t("confidenceLabel")} title={t("confidenceLabel")} className={cn("grid grid-cols-2 gap-1.5 sm:flex sm:w-auto", !compact && "w-full")}>
      {(["sure", "unsure"] as const).map((v) => {
        const on = value === v;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onChange(on ? null : v)}
            className={cn(
              compact ? "h-7" : "h-9",
              "cursor-pointer rounded-full border px-3 text-xs font-semibold whitespace-nowrap transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60",
              on ? "border-primary bg-cobalt-tint text-primary shadow-[0_0_0_1px_var(--primary)]" : "border-line-2 bg-white text-ink-2 hover:border-ink-2"
            )}
          >
            {t(v === "sure" ? "confidenceSure" : "confidenceUnsure")}
          </button>
        );
      })}
    </div>
  );
}

/** The Memory ON / OFF switch. */
export function MemoryToggle({ disabled }: { disabled?: boolean }) {
  const { t, memoryEnabled, setMemoryEnabled } = useApp();
  return (
    <label
      className={cn(
        "flex h-8 cursor-pointer items-center gap-2 rounded-[7px] border py-0.5 pr-2.5 pl-1.5 text-xs font-semibold transition-colors active:scale-[0.98]",
        memoryEnabled ? "border-teal-line bg-cobalt-tint/65 text-primary" : "border-border bg-white text-ink-2"
      )}
    >
      <Switch
        checked={memoryEnabled}
        onCheckedChange={setMemoryEnabled}
        disabled={disabled}
        aria-label="Use adaptive memory"
        className="data-[state=checked]:bg-primary"
      />
      {memoryEnabled ? t("memoryOn") : t("memoryOff")}
    </label>
  );
}
