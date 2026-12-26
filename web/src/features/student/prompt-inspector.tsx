import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { PromptPreview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export function PromptInspector({ preview }: { preview: PromptPreview | null }) {
  const { t } = useApp();
  const off = t("adaptOff");
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mt-4 rounded-[14px] border border-border bg-paper-2/65 px-5 py-3">
      <CollapsibleTrigger className="flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-semibold text-ink-2 sm:text-sm">
        <span>{t("adaptTitle")}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="min-w-0">
            <h4 className="mb-1.5 text-xs font-bold text-muted-foreground">{t("adaptPersonal")}</h4>
            <pre className="code-block">{preview ? (preview.studentBriefing ?? off) : t("adaptEmpty")}</pre>
          </div>
          <div className="min-w-0">
            <h4 className="mb-1.5 text-xs font-bold text-muted-foreground">{t("adaptClass")}</h4>
            <pre className="code-block">{preview ? (preview.batchBriefing ?? off) : t("adaptEmpty")}</pre>
          </div>
        </div>
        <h4 className="mt-3 mb-1.5 text-xs font-bold text-muted-foreground">{t("adaptGuide")}</h4>
        <pre className="code-block">{preview?.systemPrompt ?? ""}</pre>
      </CollapsibleContent>
    </Collapsible>
  );
}
