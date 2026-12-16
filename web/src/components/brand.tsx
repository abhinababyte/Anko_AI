import markUrl from "@/assets/anko-ai-mark.png";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

/**
 * অঙ্ক AI brand lockup: the √A∞ mark (cropped from the full logo, transparent background so it
 * sits on the paper colour without a white box) plus a text wordmark that stays crisp at h-14.
 */
export function BrandLockup({ showWordmark = true, wordmarkClassName }: { showWordmark?: boolean; wordmarkClassName?: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2" aria-label="অঙ্ক AI" role="img">
      <img src={markUrl} alt="" width={47} height={35} className="h-[30px] w-auto shrink-0 select-none sm:h-[34px]" draggable={false} />
      {showWordmark && (
        <span aria-hidden="true" className={cn("items-baseline gap-1 leading-none whitespace-nowrap", wordmarkClassName ?? "flex")}>
          <span lang="bn" className="font-bengali text-[1.22rem] font-bold tracking-[-0.01em] text-[#16213A]">
            অঙ্ক
          </span>
          <span className="text-[1.12rem] font-extrabold tracking-[-0.02em] text-[#1A93DF]">AI</span>
        </span>
      )}
    </div>
  );
}

/** Product footer shared by the login page and both workspaces. */
export function AppFooter({ className }: { className?: string }) {
  const { t } = useApp();
  return (
    <footer className={cn("print-hide border-t border-line-2 pt-5 text-center text-xs text-muted-foreground", className)}>
      {t("footerText")}
    </footer>
  );
}
