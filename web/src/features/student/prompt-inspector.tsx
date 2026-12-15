import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { PromptPreview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export function PromptInspector({ preview }: { preview: PromptPreview | null }) {
  const { lang } = useApp();
  const off = lang === "bn" ? "(মেমরি বন্ধ — কোনো স্মৃতি ব্যবহার করা হয়নি)" : "(memory paused — nothing recalled)";
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mt-4 rounded-[14px] border border-border bg-paper-2/65 px-5 py-3">
      <CollapsibleTrigger className="flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-semibold text-ink-2 sm:text-sm">
        <span>How Shikkhok adapts this question from your history</span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="min-w-0">
            <h4 className="mb-1.5 text-xs font-bold text-muted-foreground">Recalled personal notes</h4>
            <pre className="code-block">{preview ? (preview.studentBriefing ?? off) : "No recall loaded yet."}</pre>
          </div>
          <div className="min-w-0">
            <h4 className="mb-1.5 text-xs font-bold text-muted-foreground">Class syllabus focus</h4>
            <pre className="code-block">{preview ? (preview.batchBriefing ?? off) : "No class focus loaded yet."}</pre>
          </div>
        </div>
        <h4 className="mt-3 mb-1.5 text-xs font-bold text-muted-foreground">Tutor guidance summary</h4>
        <pre className="code-block">{preview?.systemPrompt ?? ""}</pre>
      </CollapsibleContent>
    </Collapsible>
  );
}
