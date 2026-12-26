import { Check, CircleDot, CircleX, Diamond, RotateCcw, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { Empty, StudentQuote, Tag } from "@/components/bits";
import type { I18nKey } from "@/lib/i18n";
import type { JourneyBadge, JourneyEvent } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const RUST = "border-amber-line bg-amber-tint text-terra";
const CRIMSON = "border-danger-line bg-danger-tint text-destructive";
const TEAL = "border-teal-line bg-cobalt-tint text-primary";
const FOREST = "border-emerald-line bg-emerald-tint text-emerald";

/** Each kind of event has its own shape as well as its own colour, and always a text label. */
const BADGE: Record<JourneyBadge, { label: I18nKey; icon: LucideIcon; look: string }> = {
  trap_logged: { label: "journeyTrapLogged", icon: CircleX, look: RUST },
  confident_blind_spot: { label: "journeyBlindSpot", icon: TriangleAlert, look: CRIMSON },
  relapsed: { label: "journeyRelapsed", icon: RotateCcw, look: CRIMSON },
  reopened: { label: "journeyReopened", icon: RotateCcw, look: CRIMSON },
  progress: { label: "journeyProgress", icon: CircleDot, look: TEAL },
  fragile_solve: { label: "journeyFragile", icon: Diamond, look: TEAL },
  mastered: { label: "journeyMastered", icon: ShieldCheck, look: FOREST },
  solved: { label: "journeySolved", icon: Check, look: FOREST },
};

/**
 * One student's real attempts and teacher reopens, as derived by the server (src/journey.ts).
 * Takes events oldest first and shows the newest on top. Shared by the Memory Vault and the teacher drill-down.
 */
export function JourneyTimeline({ events, className }: { events: JourneyEvent[]; className?: string }) {
  const { t, lang } = useApp();
  if (events.length === 0) return <Empty className={className}>{t("journeyEmpty")}</Empty>;
  return (
    <ol className={cn("flex flex-col", className)} data-testid="journey-timeline" aria-label={t("journeyTitle")}>
      {[...events].reverse().map((e) => {
        const main = BADGE[e.badges[0]!];
        const Shape = main.icon;
        return (
        <li
          key={e.id}
          data-badges={e.badges.join(" ")}
          className="relative min-w-0 pb-4 pl-9 text-xs before:absolute before:top-7 before:-bottom-0.5 before:left-3 before:w-px before:bg-line-2 last:pb-0 last:before:hidden [overflow-wrap:anywhere]"
        >
          <span aria-hidden="true" data-testid="journey-icon" className={cn("absolute top-0 left-0 grid size-[25px] place-items-center rounded-full border", main.look)}>
            <Shape className="size-3.5" strokeWidth={2.25} />
          </span>
          <div className="flex min-h-[25px] flex-wrap items-center gap-1.5">
            <time dateTime={e.at} className="tnum font-mono text-[0.7rem] font-semibold text-muted-foreground">
              {e.date}
            </time>
            {e.badges.map((b, i) => {
              const { label, look, icon: Icon } = BADGE[b];
              return (
                <Tag key={b} className={look}>
                  {/* the first badge's shape is the marker on the line, right beside it */}
                  {i > 0 && <Icon className="size-3" aria-hidden="true" />}
                  {t(label)}
                  {(b === "progress" || b === "mastered") && ` ${e.streak}/${e.required}`}
                </Tag>
              );
            })}
            {e.confidence && (
              <span className="rounded-full border border-line-2 bg-white px-2 py-px text-[0.66rem] font-semibold text-ink-2">
                {t(e.confidence === "sure" ? "confidenceSure" : "confidenceUnsure")}
              </span>
            )}
          </div>
          <div className="mt-1 font-semibold text-foreground">{lang === "bn" ? e.titleBn : e.titleEn}</div>
          {e.answer && (
            <p className="mt-0.5 text-ink-2">
              <strong className="font-mono">“{e.answer}”</strong>
              {e.reasoning && (
                <>
                  {" · "}
                  <StudentQuote
                    text={e.reasoning}
                    mistake={e.badges.some((b) => b === "trap_logged" || b === "relapsed" || b === "confident_blind_spot")}
                    className="text-muted-foreground"
                  />
                </>
              )}
            </p>
          )}
          {e.note && (
            <p className="mt-0.5 text-ink-2">
              {t("journeyTeacherNote")}: “{e.note}”
            </p>
          )}
          {e.sourceId && (
            <span
              data-testid="journey-source"
              className="mt-1 inline-block max-w-full rounded-[5px] border border-border bg-paper-2 px-1.5 py-px font-mono text-[0.66rem] text-muted-foreground"
            >
              {t("vaultSourceId")} {e.sourceId}
            </span>
          )}
        </li>
        );
      })}
    </ol>
  );
}

/** Small count pill for wrong answers a student felt sure about; nothing at zero. */
export function ConfidentSlipPill({ count, className }: { count: number; className?: string }) {
  const { t } = useApp();
  if (!count) return null;
  return (
    <span data-testid="confident-slip" className={cn("inline-flex", className)}>
      <Tag tone="err">
        <TriangleAlert className="size-3" aria-hidden="true" />
        {t("confidentSlip")} ×{count}
      </Tag>
    </span>
  );
}
