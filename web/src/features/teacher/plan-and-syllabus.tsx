import { ChevronDown, CloudUpload, Loader2, UploadCloud } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ItemCard, Tag } from "@/components/bits";
import { SyllabusPdfButtons } from "@/components/syllabus-pdf-dialog";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { api, postJson } from "@/lib/api";
import { errorMessage } from "@/lib/helpers";
import type { SyllabusUpload, TeacherOverview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function PlanCard({ overview, loading }: { overview: TeacherOverview | null; loading: boolean }) {
  const { t } = useApp();
  const grounding = {
    geniffy_batch_context: "Grounded in top batch mistakes and the synced class syllabus.",
    subject_syllabus_summary: "Grounded in top batch mistakes and this subject's official syllabus rules.",
    local_syllabus_file: "Grounded in top batch mistakes and the local syllabus file.",
    none: "Grounded in top batch mistakes.",
  };

  return (
    <section className="rounded-[14px] border border-line-2 bg-paper-2 p-4 sm:p-5">
      <h3 className="font-editorial text-lg font-semibold tracking-[-0.01em]">{t("tomorrowPlanTitle")}</h3>
      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
        {overview ? grounding[overview.syllabus.groundedIn] : "Grounded in top batch mistakes and shared syllabus."}
      </p>
      {!overview && loading ? (
        <div className="mt-3 space-y-2.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ) : (
        <ol className="mt-3 flex flex-col gap-3">
          {(overview?.tomorrowPlan ?? []).map((step, i) => (
            <li key={step} className="relative pl-8 text-[0.85rem] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
              <span className="tnum font-mono absolute top-0 left-0 grid size-[22px] place-items-center rounded-full border-[1.5px] border-foreground bg-white text-[0.7rem] font-bold text-foreground">
                {i + 1}
              </span>
              {step.replace(/^[\d১২৩৪]+\.\s*/, "")}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function SyllabusCard({ overview, onUploaded }: { overview: TeacherOverview | null; onUploaded: () => Promise<void> }) {
  const { t, lang, user } = useApp();
  const meta = overview?.subjectSyllabus ?? null;
  const [status, setStatus] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const report = (res: SyllabusUpload) => {
    if (!res.geniffyConfigured) {
      setStatus(`${res.filename}: Cloud memory key is not set — using local syllabus file.`);
      toast("Using local syllabus", { description: "Cloud sync key not configured" });
    } else if (res.reused) {
      setStatus(`Reused existing syllabus file (${res.filename}) — no duplicate created.`);
      toast.success("Syllabus already synced", { description: "Existing syllabus file reused" });
    } else {
      setStatus(`Uploaded ${res.filename} to the shared class knowledge base.`);
      toast.success("Syllabus uploaded", { description: res.filename });
    }
  };

  /** Idempotently loads this exact subject's official chapters + misconception rules into Geniffy. */
  const syncSubject = async () => {
    setBusy(true);
    setFileError(null);
    setStatus(lang === "bn" ? "বিষয়ের সিলেবাস সিঙ্ক হচ্ছে…" : "Syncing this subject's syllabus…");
    try {
      report(await postJson<SyllabusUpload>("/api/teacher/syllabus/subject"));
      await onUploaded();
    } catch (err) {
      setStatus(errorMessage(err));
      toast.error("Syllabus upload failed", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const upload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setFileError("Choose a syllabus or notes file first.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("File must be 5 MB or smaller.");
      return;
    }
    setBusy(true);
    setFileError(null);
    setStatus(`Uploading ${file.name}…`);
    try {
      const fd = new FormData();
      fd.append("file", file);
      report(await api<SyllabusUpload>("/api/teacher/syllabus/upload", { method: "POST", body: fd }));
      await onUploaded();
    } catch (err) {
      setStatus(errorMessage(err));
      toast.error("File upload failed", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[14px] border border-line-2 bg-paper-2 p-4 sm:p-5">
      <h3 className="font-editorial text-lg font-semibold tracking-[-0.01em]">{t("subjectSyllabusTitle")}</h3>
      {meta ? (
        <div className="mt-1.5 rounded-[10px] border border-border bg-white px-3 py-2">
          <p className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]" lang={lang === "bn" ? "bn" : undefined}>
            {lang === "bn" ? meta.titleBn : meta.titleEn}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Tag tone="cobalt">{meta.classScope}</Tag>
            <Tag tone="neutral" className="font-mono">
              {meta.pdfFilename}
            </Tag>
          </div>
          <p className="mt-1.5 text-[0.7rem] leading-snug text-muted-foreground [overflow-wrap:anywhere]">{meta.sourcePaperLabel.split(" — ")[0]}</p>
        </div>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Uploaded once to your shared class knowledge base; identical uploads are automatically reused.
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
          {lang === "bn"
            ? "এই বিষয়ের সরকারি অধ্যায় ও ভুলের নিয়ম একবারই আপলোড হয়; একই ফাইল আবার পাঠালে পুরোনোটিই ব্যবহার হয়।"
            : "Loads this subject's official chapters and misconception rules once; an identical upload reuses the existing file."}
        </p>
        <form onSubmit={upload} noValidate className="flex flex-col gap-2 rounded-[10px] border border-dashed border-line-2 bg-paper/70 p-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="file"
              accept=".md,.txt,.pdf,.docx,.csv,.html"
              aria-label="Syllabus or notes file"
              className="min-w-0 flex-[1_1_160px] text-xs file:mr-2 file:cursor-pointer file:rounded-md file:border file:border-line-2 file:bg-white file:px-2.5 file:py-1.5 file:text-xs file:font-semibold"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setFileError(null);
              }}
            />
            <Button type="submit" variant="outline" size="sm" className="min-h-9 bg-white" disabled={busy || !file}>
              <UploadCloud aria-hidden="true" />
              Upload
            </Button>
          </div>
          {fileError && (
            <p role="alert" className="text-xs font-semibold text-destructive">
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
              {s.title || s.id} · {s.status}
            </ItemCard>
          ))}
        </div>
      )}

      <Collapsible open={open} onOpenChange={setOpen} className="mt-3">
        <CollapsibleTrigger className="flex min-h-8 cursor-pointer items-center gap-1 text-xs font-semibold text-ink-2">
          View active syllabus excerpt
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <pre className="code-block mt-2">{(overview?.batchContext.contextText ?? "").slice(0, 2000) || "(empty)"}</pre>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
