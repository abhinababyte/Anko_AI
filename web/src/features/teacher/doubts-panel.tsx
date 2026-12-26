import { ChevronDown, Flag, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Empty, ErrorBanner } from "@/components/bits";
import { DoubtComposer, DoubtThread, useDoubts } from "@/components/doubt-parts";
import { Button } from "@/components/ui/button";
import { answerDoubt, fetchTeacherDoubts } from "@/lib/api";
import { localDigits } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

/**
 * Doubts from this teacher's locked exam and subject; the server sends no others. Closed it is one flag
 * line above the class figures; open it pushes them down, so it never covers another card.
 */
export function DoubtsPanel() {
  const { t, lang } = useApp();
  const [open, setOpen] = useState(false);
  const { data, loading, failed, refresh } = useDoubts(fetchTeacherDoubts);
  const waiting = data?.openCount ?? 0;
  const doubts = data?.doubts ?? [];

  const reply = async (id: string, text: string, image: File | null) => {
    try {
      await answerDoubt(id, text, image);
      toast.success(t("doubtSolutionSent"));
    } finally {
      await refresh(); // also after "already answered", which then shows the other teacher's solution
    }
  };

  return (
    <section
      aria-label={t("doubtsTeacherTitle")}
      data-testid="doubts-panel"
      className={cn("print-hide mb-4 rounded-[14px] border bg-white shadow-[var(--shadow-card)]", waiting > 0 ? "border-amber-line" : "border-border")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-9 min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-[8px] text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} aria-hidden="true" />
            {t("doubtsTeacherTitle")}
          </span>
          <span
            data-testid="doubts-flag"
            className={cn(
              "tnum inline-flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1 text-xs font-bold",
              waiting > 0 ? "border-amber-line bg-amber-tint text-terra" : "border-border bg-paper-2 text-ink-2"
            )}
          >
            <Flag className="size-3.5" aria-hidden="true" />
            {data ? (waiting > 0 ? fill(t(waiting === 1 ? "doubtsWaitingOne" : "doubtsWaiting"), { n: localDigits(waiting, lang) }) : t("doubtsNoneWaiting")) : "…"}
          </span>
        </button>
        <Button type="button" variant="outline" size="sm" className="bg-white text-xs active:scale-100" onClick={() => void refresh()} disabled={loading}>
          <RotateCcw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
          {t("vaultRefresh")}
        </Button>
      </div>

      {failed && <ErrorBanner message={t("doubtErrLoad")} className="mx-4 mb-3" />}
      {open && (
        <div className="border-t border-border bg-paper/60 p-4">
          {data && !doubts.length && <Empty>{t("doubtNoneTeacher")}</Empty>}
          <ul className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
            {doubts.map((d) => (
              <li key={d.id} data-testid="doubt" className="min-w-0 rounded-[12px] border border-border bg-white p-3.5">
                <DoubtThread doubt={d} askedBy={d.studentName} />
                {d.status === "open" && (
                  <div className="mt-3 border-t border-border pt-3">
                    <DoubtComposer
                      label={t("doubtSolutionLabel")}
                      placeholder={t("doubtSolutionPlaceholder")}
                      sendLabel={t("doubtSendSolution")}
                      maxLength={4000}
                      onSend={(text, image) => reply(d.id, text, image)}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
