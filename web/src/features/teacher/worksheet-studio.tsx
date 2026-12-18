import { Check, Download, Printer, X } from "lucide-react";
import { ErrorBanner, Tag } from "@/components/bits";
import { Segmented } from "@/components/segmented";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import type { Lang, Worksheet } from "@/lib/types";

export function WorksheetStudio({
  worksheet: ws,
  loading,
  error,
  onRetry,
  wsLang,
  setWsLang,
}: {
  worksheet: Worksheet | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  wsLang: Lang;
  setWsLang: (l: Lang) => void;
}) {
  const print = () => {
    document.body.classList.add("print-worksheet");
    const done = () => {
      document.body.classList.remove("print-worksheet");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };

  const download = () => {
    if (!ws) return;
    const url = URL.createObjectURL(new Blob([ws.markdown], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    const slug = [ws.scope?.examId, ws.scope?.subjectId, ws.scope?.chapterId !== "all" ? ws.scope?.chapterId : null].filter(Boolean).join("-");
    a.download = `remedial-worksheet-${slug ? `${slug}-` : ""}${ws.language}-${ws.date}.md`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const bn = ws?.language === "bn";
  const L = bn
    ? {
        why: "কেন ভুল হয়",
        quote: "একজন শিক্ষার্থীর যুক্তি",
        ex: "উদাহরণ: ভুল বনাম সঠিক",
        trap: "ভুল",
        correct: "সঠিক",
        practice: "অনুশীলনী",
        key: "উত্তরমালা (শিক্ষকের জন্য)",
        for: "যাদের জন্য",
        syl: "সিলেবাস",
      }
    : {
        why: "Why students fail",
        quote: "A student's reasoning",
        ex: "Worked example: trap vs correct",
        trap: "Trap",
        correct: "Correct",
        practice: "Practice",
        key: "Answer key (teacher only)",
        for: "For",
        syl: "Syllabus",
      };

  return (
    <section id="worksheetCard" className="mt-6 rounded-[16px] border border-line-2 bg-paper-2 p-5 sm:p-6">
      <div className="worksheet-actions flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-[1_1_280px]">
          <h2 className="font-editorial text-xl font-semibold tracking-[-0.015em]">Remedial Worksheet Studio</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Top active batch misconceptions · worked trap-vs-correct example · 2 practice items each · answer key last.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<Lang>
            size="sm"
            label="Worksheet language"
            value={wsLang}
            onChange={setWsLang}
            options={[
              { value: "en", label: "English" },
              { value: "bn", label: "বাংলা", lang: "bn" },
            ]}
          />
          <Button type="button" variant="outline" size="sm" className="min-h-9 bg-white" onClick={print} disabled={!ws}>
            <Printer aria-hidden="true" />
            Print Worksheet
          </Button>
          <Button type="button" variant="outline" size="sm" className="min-h-9 bg-white" onClick={download} disabled={!ws}>
            <Download aria-hidden="true" />
            Download (.md)
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={onRetry} className="mt-4" />}

      <div className="worksheet-stage mt-4 rounded-[12px] border border-line-2 bg-paper/75 p-2 sm:p-6">
        <article
          lang={bn ? "bn" : "en"}
          className="worksheet mx-auto max-w-[800px] rounded-[10px] border border-border bg-white px-5 py-6 shadow-[var(--shadow-card)] [overflow-wrap:anywhere] sm:px-12 sm:py-10"
        >
          {loading && !ws ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-7 w-72" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : !ws ? (
            <p className="text-muted-foreground">Worksheet unavailable.</p>
          ) : (
            <>
              <h1>{ws.title}</h1>
              <p className="tnum font-mono text-xs text-muted-foreground">
                {ws.batchId} · {ws.date}
              </p>
              {ws.subjectSyllabus && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Tag tone="cobalt">{ws.subjectSyllabus.classScope}</Tag>
                  <Tag tone="neutral" className="max-w-full truncate">
                    {ws.subjectSyllabus.sourcePaperLabel.split(" · ")[0]}
                  </Tag>
                </div>
              )}
              <p className="mt-3 text-ink-2 italic">{ws.instructions}</p>
              {ws.sections.length === 0 && <p className="mt-3 text-muted-foreground">No active misconceptions — nothing to remediate.</p>}
              {ws.sections.map((s, i) => (
                <section key={s.misconceptionId} className="ws-section">
                  <h2 className="font-editorial mt-7 mb-1 border-b-[1.5px] border-foreground pb-1.5 text-[1.15rem] font-semibold">
                    {i + 1}. {s.title}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {s.topic} · {L.for}: {s.studentsAffected.join(", ")}
                  </p>
                  <p className="my-1.5">
                    {L.why}: {s.whyStudentsFail}
                  </p>
                  {s.studentQuote && (
                    <blockquote className="my-1.5 rounded-lg border border-border bg-paper px-3.5 py-2.5 text-ink-2">
                      {L.quote}: “{s.studentQuote}”
                    </blockquote>
                  )}
                  {s.syllabusLine && (
                    <p className="my-1.5 border-t border-border pt-2 text-sm text-muted-foreground">
                      {L.syl}: {s.syllabusLine}
                    </p>
                  )}
                  <div className="ws-example mt-2 rounded-lg border border-line-2 bg-paper px-3.5 py-2.5">
                    <h3 className="mb-1.5 text-xs font-bold text-muted-foreground">{L.ex}</h3>
                    <p className="ws-q tnum font-mono font-bold">{s.workedExample.question}</p>
                    <p className="ws-trap my-1 flex items-center gap-1.5 text-terra">
                      <X className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {L.trap}: {s.workedExample.trapAnswer} — “{s.workedExample.trapReasoning}”
                      </span>
                    </p>
                    <p className="ws-correct flex items-center gap-1.5 font-semibold text-primary">
                      <Check className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {L.correct}: {s.workedExample.correctAnswer} — {s.workedExample.correctMethod}
                      </span>
                    </p>
                  </div>
                  <h3 className="mt-4 mb-1.5 text-xs font-bold text-muted-foreground">{L.practice}</h3>
                  <ol className="ws-practice list-decimal pl-6">
                    {s.practice.map((p) => (
                      <li key={p.n} value={p.n} className="mb-3.5 font-semibold">
                        {p.prompt}
                        <div className="ws-blank" />
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
              <section className="ws-answer-key mt-8 border-t border-dashed border-line-2 pt-1">
                <h2 className="font-editorial mt-6 mb-2 border-b-[1.5px] border-primary pb-1.5 text-[1.12rem] font-semibold text-primary">
                  {L.key}
                </h2>
                <ol className="tnum list-decimal pl-6">
                  {ws.answerKey.map((k) => (
                    <li key={k.n} value={k.n}>
                      {k.answer} — {k.hint}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
