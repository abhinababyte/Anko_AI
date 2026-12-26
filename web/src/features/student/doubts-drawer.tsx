import { MessageCircleQuestion, RotateCcw, X } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Drawer } from "vaul";
import { Empty, ErrorBanner } from "@/components/bits";
import { DoubtComposer, DoubtThread, useDoubts } from "@/components/doubt-parts";
import { Button } from "@/components/ui/button";
import { fetchMyDoubts, sendDoubt } from "@/lib/api";
import { examName, subjectName } from "@/lib/curriculum";
import { localDigits, useMediaQuery } from "@/lib/helpers";
import type { ExamId, SubjectId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

/** The toolbar button and its slide-over: ask a teacher of this exam and subject, and read their solutions. */
export function DoubtsDrawer({ examId, subjectId }: { examId: ExamId; subjectId: SubjectId }) {
  const { t, lang, bootstrap } = useApp();
  const wide = useMediaQuery("(min-width: 900px)");
  const [open, setOpen] = useState(false);
  const load = useCallback(() => fetchMyDoubts(subjectId), [subjectId]);
  const { data, loading, failed, refresh } = useDoubts(load);
  const answered = data?.answeredCount ?? 0;
  const doubts = data?.doubts ?? [];

  const send = async (text: string, image: File | null) => {
    await sendDoubt(subjectId, text, image);
    toast.success(t("doubtSent"));
    await refresh();
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        data-testid="doubts-button"
        className="relative h-8 bg-white px-2.5 text-xs active:scale-100"
        onClick={() => {
          setOpen(true);
          void refresh();
        }}
      >
        <MessageCircleQuestion className="size-3.5 text-primary" aria-hidden="true" />
        {t("doubtsBtn")}
        {answered > 0 && (
          // on the corner, so the button never grows and squeezes the subject's name
          <span className="tnum absolute -top-2 -right-2 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-emerald px-1 text-[0.66rem] leading-none font-bold text-white">
            {localDigits(answered, lang)}
            <span className="sr-only"> {t("doubtAnswered")}</span>
          </span>
        )}
      </Button>

      <Drawer.Root open={open} onOpenChange={setOpen} direction={wide ? "right" : "bottom"}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-chalkboard/40 backdrop-blur-[1px]" />
          <Drawer.Content
            aria-describedby={undefined}
            data-testid="doubts-drawer"
            className={cn(
              "fixed z-50 flex flex-col bg-paper shadow-[var(--shadow-float)] outline-none",
              wide ? "inset-y-0 right-0 w-[min(520px,92vw)] border-l border-line-2" : "inset-x-0 bottom-0 h-[90dvh] rounded-t-2xl border-t border-line-2"
            )}
          >
            {!wide && <div aria-hidden="true" className="mx-auto mt-3 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-line-2" />}
            <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
              <div className="min-w-0">
                <Drawer.Title className="font-editorial text-xl font-semibold tracking-[-0.015em]">{t("doubtAskTitle")}</Drawer.Title>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  <strong className="font-bold text-primary">
                    {examName(bootstrap, examId, lang)} · {subjectName(bootstrap, subjectId, lang)}
                  </strong>{" "}
                  {t("doubtAskDesc")}
                </p>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label={t("profileClose")}>
                <X aria-hidden="true" />
              </Button>
            </div>

            {/* selecting or scrolling here must not drag the drawer away */}
            <div data-vaul-no-drag className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
              <div className="rounded-[12px] border border-border bg-white p-3.5 shadow-[var(--shadow-card)]">
                <DoubtComposer label={t("doubtLabel")} placeholder={t("doubtPlaceholder")} sendLabel={t("doubtSubmit")} maxLength={2000} onSend={send} />
              </div>

              <div className="mt-5 mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-foreground">{t("doubtMine")}</h3>
                <Button type="button" variant="outline" size="sm" className="bg-white text-xs active:scale-100" onClick={() => void refresh()} disabled={loading}>
                  <RotateCcw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
                  {t("vaultRefresh")}
                </Button>
              </div>
              {failed && <ErrorBanner message={t("doubtErrLoad")} className="mb-2" />}
              {data && !doubts.length && <Empty>{t("doubtNoneMine")}</Empty>}
              <ul className="flex flex-col gap-2.5">
                {doubts.map((d) => (
                  <li key={d.id} data-testid="doubt" className="rounded-[12px] border border-border bg-white p-3.5">
                    <DoubtThread doubt={d} />
                  </li>
                ))}
              </ul>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}
