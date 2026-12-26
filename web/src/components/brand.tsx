import markUrl from "@/assets/anko-ai-mark.png";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

/**
 * অঙ্ক AI brand lockup: the √A∞ mark (cropped from the full logo, transparent background so it
 * sits on the paper colour without a white box) plus a text wordmark that stays crisp at h-14.
 */
export function BrandLockup({
  showWordmark = true,
  wordmarkClassName,
  size = "default",
}: {
  showWordmark?: boolean;
  wordmarkClassName?: string;
  /** "lg" is the login page's larger lockup; workspace headers keep the compact default. */
  size?: "default" | "lg";
}) {
  const lg = size === "lg";
  return (
    <div className={cn("brand-lockup flex shrink-0 items-center", lg ? "gap-2.5" : "gap-2")} aria-label="অঙ্ক AI" role="img">
      <img
        src={markUrl}
        alt=""
        width={47}
        height={35}
        className={cn("w-auto shrink-0 select-none", lg ? "h-[36px] sm:h-[42px]" : "h-[30px] sm:h-[34px]")}
        draggable={false}
      />
      {showWordmark && (
        <span aria-hidden="true" className={cn("items-baseline leading-none whitespace-nowrap", lg ? "gap-1.5" : "gap-1", wordmarkClassName ?? "flex")}>
          <span lang="bn" className={cn("font-bengali font-bold tracking-[-0.01em] text-[#16213A]", lg ? "text-[1.42rem] sm:text-[1.52rem]" : "text-[1.22rem]")}>
            অঙ্ক
          </span>
          <span className={cn("font-extrabold tracking-[-0.02em] text-[#1A93DF]", lg ? "text-[1.32rem] sm:text-[1.4rem]" : "text-[1.12rem]")}>AI</span>
        </span>
      )}
    </div>
  );
}

/** Product footer shared by the login page and both workspaces. */
export function AppFooter({ className }: { className?: string }) {
  const { t } = useApp();
  return (
    <footer className={cn("print-hide mx-auto w-full max-w-lg border-t border-line-2 pt-3.5 text-center text-xs text-muted-foreground", className)}>
      {t("footerText")}
    </footer>
  );
}
