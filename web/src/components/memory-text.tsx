import { CheckCheck } from "lucide-react";
import { Tag } from "@/components/bits";
import { humanizeMemory } from "@/lib/humanize";
import { useApp } from "@/state/app-state";

/** Geniffy memory text without internal keys; a literal "[Corrected: mastered]" marker becomes a small pill. */
export function MemoryText({ text }: { text: string }) {
  const { t, lang, bootstrap } = useApp();
  // split() with one group: even parts are prose, odd parts are what the marker said
  return text.split(/\[Corrected:\s*([^\]]*)\]\s*/i).map((part, i) =>
    i % 2 === 0 ? (
      humanizeMemory(part, bootstrap, lang)
    ) : (
      <span key={i} data-testid="corrected-pill" className="mr-1.5 inline-flex align-middle">
        <Tag tone="mastered" className="font-sans">
          <CheckCheck className="size-3" aria-hidden="true" />
          {/^mastered$/i.test(part.trim()) || !part.trim() ? t("correctedMastered") : `${t("corrected")}: ${humanizeMemory(part.trim(), bootstrap, lang)}`}
        </Tag>
      </span>
    )
  );
}
