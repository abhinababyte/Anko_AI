import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "ok" | "warn" | "err" | "active" | "mastered" | "flight" | "cobalt";

const toneClass: Record<Tone, string> = {
  neutral: "bg-paper-2 text-ink-2",
  ok: "bg-emerald-tint text-emerald",
  warn: "bg-amber-tint text-amber",
  err: "bg-[#fbe8eb] text-destructive",
  active: "bg-terra-tint text-terra",
  mastered: "bg-emerald-tint text-emerald",
  flight: "bg-amber-tint text-amber",
  cobalt: "bg-cobalt-tint text-cobalt-ink",
};

/** Small rounded label; colour always paired with text, never colour alone. */
export function Tag({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("tnum inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-bold whitespace-nowrap", toneClass[tone], className)}>
      {children}
    </span>
  );
}

/** Topbar status pill with a leading dot. */
export function StatusPill({ tone, children, title }: { tone: "ok" | "warn" | "neutral" | "err"; children: ReactNode; title?: string }) {
  const dot = { ok: "bg-emerald", warn: "bg-amber", neutral: "bg-faint", err: "bg-destructive" }[tone];
  return (
    <span title={title} className="inline-flex items-center gap-1.5 rounded-full border border-line-2 bg-card px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-ink-2">
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", dot)} />
      {children}
    </span>
  );
}

/** Card section title row. */
export function SectionTitle({ eyebrow, title, children, className }: { eyebrow?: string; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-2", className)}>
      <div className="min-w-0 flex-1">
        {eyebrow && <div className="eyebrow mb-1 text-muted-foreground">{eyebrow}</div>}
        <h2 className="text-lg font-bold tracking-[-0.015em]">{title}</h2>
      </div>
      {children}
    </div>
  );
}

/** Empty state for lists. */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[10px] border border-dashed border-line-2 p-4 text-center text-sm text-faint">{children}</p>;
}

/** Inline list item with a left semantic accent. */
export function ItemCard({
  accent = "terra",
  dashed,
  children,
  className,
}: {
  accent?: "terra" | "emerald" | "amber" | "line";
  dashed?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const bar = { terra: "before:bg-terra", emerald: "before:bg-emerald", amber: "before:bg-amber", line: "before:bg-line-2" }[accent];
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col gap-1 rounded-[10px] border bg-white px-3 py-2.5 [overflow-wrap:anywhere] before:absolute before:top-2.5 before:bottom-2.5 before:-left-px before:w-[3px] before:rounded-r-[3px]",
        bar,
        dashed && "border-dashed border-emerald-line bg-transparent",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-[5px] border border-line-2 bg-white px-1.5 font-mono text-[0.68rem] font-medium text-muted-foreground shadow-[0_1px_0_var(--line-2)]">
      {children}
    </kbd>
  );
}
