import { AlertTriangle, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "ok" | "warn" | "err" | "active" | "mastered" | "flight" | "cobalt";

const toneClass: Record<Tone, string> = {
  neutral: "bg-paper-2 text-ink-2 border border-border",
  ok: "bg-emerald-tint text-emerald border border-emerald-line",
  warn: "bg-amber-tint text-terra border border-amber-line",
  err: "bg-danger-tint text-destructive border border-danger-line",
  active: "bg-amber-tint text-terra border border-amber-line",
  mastered: "bg-emerald-tint text-emerald border border-emerald-line",
  flight: "bg-amber-tint text-terra border border-amber-line",
  cobalt: "bg-cobalt-tint text-cobalt-ink border border-teal-line",
};

/** Crisp editorial tag; subtle architectural border + tint, never heavy bubble bloat. */
export function Tag({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("tnum inline-flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-0.5 text-[0.69rem] font-semibold whitespace-nowrap", toneClass[tone], className)}>
      {children}
    </span>
  );
}

/** The server's stand-ins for missing reasoning (src/tutor.ts): not the student's words, so never quoted or highlighted. */
const NOT_A_QUOTE = new Set(["(no reasoning typed)", "(no reasoning given)", "(reconstructed from Geniffy)", "(from Geniffy)", "(reasoning not stored locally — see Geniffy memory)"]);

/**
 * A student's own words, verbatim. `mistake` adds the amber highlighter stroke. Bengali script has no
 * italic, so a quote containing it stays upright in either app language.
 */
export function StudentQuote({ text, mistake = true, className }: { text: string; mistake?: boolean; className?: string }) {
  if (NOT_A_QUOTE.has(text)) return <span className={className}>{text}</span>;
  const bengali = /[\u0980-\u09FF]/.test(text);
  return (
    <span lang={bengali ? "bn" : undefined} className={cn("[overflow-wrap:anywhere]", !bengali && "italic", className)}>
      <span className={cn(mistake && "mistake-wash")}>“{text}”</span>
    </span>
  );
}

/** Topbar status indicator with a semantic dot. */
export function StatusPill({ tone, children, title }: { tone: "ok" | "warn" | "neutral" | "err"; children: ReactNode; title?: string }) {
  const dot = { ok: "bg-emerald", warn: "bg-amber-fill", neutral: "bg-faint", err: "bg-destructive" }[tone];
  return (
    <span title={title} className="inline-flex h-7 items-center gap-1.5 rounded-[7px] border border-border bg-white px-2.5 text-[0.72rem] font-semibold whitespace-nowrap text-ink-2">
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", dot)} />
      {children}
    </span>
  );
}

/** Editorial section heading row using Fraunces display typography. */
export function SectionTitle({ title, subtitle, children, className }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5", className)}>
      <div className="min-w-[min(100%,15rem)] flex-1">
        <h2 className="font-editorial text-[1.28rem] leading-tight font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
        {subtitle && <p className="mt-1 max-w-[64ch] text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Empty state for lists. */
export function Empty({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("rounded-[10px] border border-dashed border-line-2 bg-paper/70 p-4 text-center text-sm text-muted-foreground", className)}>{children}</p>;
}

/** Clean bordered list row on paper (single border elevation, zero side-stripe hacks). */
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
  const borderColor = {
    terra: "border-amber-line bg-amber-tint",
    amber: "border-amber-line bg-amber-tint",
    emerald: "border-emerald-line bg-emerald-tint/55",
    line: "border-border bg-white",
  }[accent];

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-[10px] border px-3.5 py-2.5 [overflow-wrap:anywhere]",
        borderColor,
        dashed && "border-dashed bg-white/80",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[0.8em] text-foreground [overflow-wrap:anywhere]">{children}</code>;
}

/** Consistent inline error banner with optional retry button. */
export function ErrorBanner({
  message,
  onRetry,
  retryLabel = "Retry",
  className,
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn("flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-danger-line bg-danger-tint px-4 py-2.5 text-sm font-semibold text-destructive", className)}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
        <span className="[overflow-wrap:anywhere]">{message}</span>
      </span>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="border-danger-line bg-white text-destructive hover:bg-white/90">
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
