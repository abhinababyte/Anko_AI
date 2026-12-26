import { Tag } from "@/components/bits";
import { localDigits } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import type { I18nKey } from "@/lib/i18n";
import type { RetentionInfo } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const TIER = {
  strong: { label: "retentionStrong", tone: "mastered", bar: "bg-emerald" },
  fading: { label: "retentionFading", tone: "active", bar: "bg-amber-fill" },
  at_risk: { label: "retentionAtRisk", tone: "err", bar: "bg-destructive" },
} as const satisfies Record<RetentionInfo["tier"], { label: I18nKey; tone: string; bar: string }>;

/** The app's own recall estimate for a mastered trap on the session date. Never presented as a Geniffy feature. */
export function RetentionMeter({ retention }: { retention: RetentionInfo }) {
  const { t, lang } = useApp();
  const tier = TIER[retention.tier];
  const value = `${t(tier.label)} · ${localDigits(retention.percent, lang)}%`;
  const detail = fill(t("retentionDetail"), { d: localDigits(retention.daysElapsed, lang), s: localDigits(retention.stabilityDays, lang) });
  return (
    <div className="mt-1 w-full" data-testid="retention" data-tier={retention.tier} title={`${t("retentionCaption")}. ${detail}`}>
      <div className="flex items-center gap-2">
        <div
          role="meter"
          aria-label={t("retentionLabel")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={retention.percent}
          aria-valuetext={`${value}. ${detail}`}
          className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-line-2/60"
        >
          <div className={cn("h-full rounded-full transition-[width,background-color] duration-700 ease-out", tier.bar)} style={{ width: `${retention.percent}%` }} />
        </div>
        <Tag tone={tier.tone}>{value}</Tag>
      </div>
      <p className="mt-1 text-[0.68rem] leading-snug text-muted-foreground">{t("retentionCaption")}</p>
    </div>
  );
}
