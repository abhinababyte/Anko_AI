import { ChevronDown, CloudUpload, Loader2, UploadCloud } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ItemCard, Tag } from "@/components/bits";
import { SyllabusPdfButtons } from "@/components/syllabus-pdf-dialog";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { api, postJson } from "@/lib/api";
import { classScope, examName, subjectName } from "@/lib/curriculum";
import { errorMessage, localDigits } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import type { I18nKey } from "@/lib/i18n";
import type { SyllabusUpload, TeacherOverview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const NUMBERED = /^[\d০-৯]+\.\s*/;

const GROUNDING: Record<TeacherOverview["syllabus"]["groundedIn"], I18nKey> = {
  geniffy_batch_context: "planGeniffy",
  subject_syllabus_summary: "planSubject",
  local_syllabus_file: "planLocal",
  none: "planNone",
};

const SOURCE_STATUS: Record<string, I18nKey> = {
  learned: "vaultStatusLearned",
  reading: "vaultStatusReading",
  waiting: "vaultStatusPending",
  pending: "vaultStatusPending",
  failed: "vaultStatusFailed",
};

export function PlanPanel({ overview, loading }: { overview: TeacherOverview | null; loading: boolean }) {
  const { t, lang } = useApp();
  const plan = overview?.tomorrowPlan ?? [];
  // the server may add an unnumbered hint after the steps
  const steps = plan.filter((s) => NUMBERED.test(s));
  const hints = plan.filter((s) => !NUMBERED.test(s));
  return (
    <div data-testid="plan-panel">
      <h3 className="font-editorial text-lg font-semibold tracking-[-0.01em]">{t("tomorrowPlanTitle")}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
        {t(overview ? GROUNDING[overview.syllabus.groundedIn] : "planNone")}
      </p>
      {!overview && loading ? (
        <div className="mt-3 space-y-2.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ) : (
        <ol className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-border pt-4 xl:grid-cols-2">
          {steps.map((step, i) => (
            <li key={step} className="relative pl-8 text-[0.88rem] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
              <span className="tnum font-mono absolute top-0 left-0 grid size-[22px] place-items-center rounded-full border-[1.5px] border-foreground bg-white text-[0.7rem] font-bold text-foreground">
                {localDigits(i + 1, lang)}
              </span>
              {step.replace(NUMBERED, "")}
            </li>
          ))}
        </ol>
      )}
      {hints.map((h) => (
        <p key={h} className="mt-3 text-xs text-muted-foreground">
          {h}
        </p>
      ))}
    </div>
  );
}

export function SyllabusCard({ overview, onUploaded }: { overview: TeacherOverview | null; onUploaded: () => Promise<void> }) {
  const { t, lang, user, bootstrap } = useApp();
  const meta = overview?.subjectSyllabus ?? null;
  // the class scope has its own pill, so the title is only the exam and the subject
  const title = [examName(bootstrap, user?.exam, lang) || user?.examLabel, subjectName(bootstrap, user?.subject, lang) || user?.subjectLabel]
    .filter(Boolean)
    .join(" · ");
  const [status, setStatus] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const report = (res: SyllabusUpload) => {
    if (!res.geniffyConfigured) {
      setStatus(fill(t("sylNoKey"), { file: res.filename }));
      toast(t("sylNoKeyToast"));
    } else if (res.reused) {
      setStatus(fill(t("sylReused"), { file: res.filename }));
      toast.success(t("sylReusedToast"));
    } else {
      setStatus(fill(t("sylUploaded"), { file: res.filename }));
      toast.success(t("sylUploadedToast"), { description: res.filename });
    }
  };

  /** Idempotently loads this exact subject's official chapters + misconception rules into Geniffy. */
  const syncSubject = async () => {
    setBusy(true);
    setFileError(null);
    setStatus(t("sylSyncing"));
    try {
      report(await postJson<SyllabusUpload>("/api/teacher/syllabus/subject"));
      await onUploaded();
    } catch (err) {
      setStatus(errorMessage(err));
      toast.error(t("sylFailed"), { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const upload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setFileError(t("sylErrChoose"));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError(t("sylErrSize"));
      return;
    }
    setBusy(true);
    setFileError(null);
    setStatus(fill(t("sylUploading"), { file: file.name }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      report(await api<SyllabusUpload>("/api/teacher/syllabus/upload", { method: "POST", body: fd }));
      await onUploaded();
    } catch (err) {
      setStatus(errorMessage(err));
      toast.error(t("sylFileFailed"), { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section data-testid="syllabus-card" className="rounded-[14px] border border-line-2 bg-paper-2 p-4 sm:p-5">
      <h2 className="font-editorial text-lg font-semibold tracking-[-0.01em]">{t("subjectSyllabusTitle")}</h2>
      {meta ? (
        <div className="mt-1.5 rounded-[10px] border border-border bg-white px-3 py-2">
          <p className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]" lang={lang === "bn" ? "bn" : undefined}>
            {title}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Tag tone="cobalt">{classScope(user?.exam, lang) || meta.classScope}</Tag>
            <Tag tone="neutral" className="font-mono">
              {meta.pdfFilename}
            </Tag>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          {t("sylIntro")}
        </p>
      )}
      <div className="mt-2.5">
        <SyllabusPdfButtons examId={user?.exam} subjectId={user?.subject} syllabusMeta={meta} />
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <Button type="button" size="sm" className="min-h-9" onClick={syncSubject} disabled={busy}>
          {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <CloudUpload className="size-3.5" aria-hidden="true" />}
          {t("syncSubjectSyllabus")}
        </Button>
        <p className="text-[0.7rem] leading-snug text-muted-foreground">
          {t("sylSyncHint")}
        </p>
        <form onSubmit={upload} noValidate className="flex flex-col gap-1.5 rounded-[9px] border border-dashed border-line-2 bg-paper/70 p-1.5">
          <div className="flex items-center gap-2">
            {/* the browser writes its own file button in the system's language, so it is hidden behind this label */}
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md text-xs focus-within:outline-2 focus-within:outline-ring">
              <span className="inline-flex h-8 shrink-0 items-center rounded-md border border-line-2 bg-white px-2.5 font-semibold">{t("sylChoose")}</span>
              <span className="min-w-0 truncate text-muted-foreground">{file?.name ?? t("sylNoFile")}</span>
              <input
                type="file"
                accept=".md,.txt,.pdf,.docx,.csv,.html"
                aria-label={t("sylFileLabel")}
                className="sr-only"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setFileError(null);
                }}
              />
            </label>
            <Button type="submit" variant="outline" size="sm" className="h-8 shrink-0 bg-white px-2.5 text-xs" disabled={busy || !file}>
              <UploadCloud aria-hidden="true" />
              {t("sylUpload")}
            </Button>
          </div>
          {fileError && (
            <p role="alert" className="px-1 text-xs font-semibold text-destructive">
              {fileError}
            </p>
          )}
        </form>
      </div>

      {status && (
        <p role="status" className="mt-2 text-xs font-medium text-ink-2">
          {status}
        </p>
      )}

      {(overview?.batchContext.sources ?? []).length > 0 && (
        <div className="mt-2 flex flex-col gap-1.5">
          {overview!.batchContext.sources.map((s) => (
            <ItemCard key={s.id} accent="line" className="text-xs">
              {s.title || s.id} · {SOURCE_STATUS[s.status] ? t(SOURCE_STATUS[s.status]!) : s.status}
            </ItemCard>
          ))}
        </div>
      )}

      <Collapsible open={open} onOpenChange={setOpen} className="mt-3">
        <CollapsibleTrigger className="flex min-h-8 cursor-pointer items-center gap-1 text-xs font-semibold text-ink-2">
          {t("sylExcerpt")}
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <pre className="code-block mt-2">{(overview?.batchContext.contextText ?? "").slice(0, 2000) || t("sylEmpty")}</pre>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
