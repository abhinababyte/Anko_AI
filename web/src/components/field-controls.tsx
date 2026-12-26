import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const baseInputClass =
  "w-full min-w-0 rounded-[10px] border border-line-2 bg-paper-sheet px-3.5 text-[0.94rem] font-medium text-foreground transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-faint hover:border-ink-2/50 focus:border-ring focus:bg-white focus:ring-[3px] focus:ring-ring/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus:ring-destructive/20";

export function Field({
  id,
  label,
  action,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  /** small control at the end of the label row; it doesn't make the row taller */
  action?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="min-w-0 text-xs font-semibold tracking-[0.01em] text-ink-2">
          {label}
        </label>
        {action && <div className="-my-1 flex shrink-0">{action}</div>}
      </div>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput({
  className,
  errorId,
  hasError,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { errorId?: string; hasError?: boolean }) {
  return (
    <input
      {...props}
      aria-invalid={hasError ? "true" : undefined}
      aria-describedby={hasError && errorId ? errorId : props["aria-describedby"]}
      className={cn(baseInputClass, "h-11", className)}
    />
  );
}

export function TextArea({
  className,
  errorId,
  hasError,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { errorId?: string; hasError?: boolean }) {
  return (
    <textarea
      {...props}
      aria-invalid={hasError ? "true" : undefined}
      aria-describedby={hasError && errorId ? errorId : props["aria-describedby"]}
      className={cn(baseInputClass, "min-h-[76px] resize-y py-2.5 leading-normal", className)}
    />
  );
}
