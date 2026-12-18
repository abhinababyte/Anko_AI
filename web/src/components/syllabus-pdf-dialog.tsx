import { Download, ExternalLink, FileText, MonitorSmartphone, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { syllabusPdfUrl } from "@/lib/api";
import { examName, subjectName } from "@/lib/curriculum";
import type { ExamId, SubjectId, SubjectSyllabusMeta } from "@/lib/types";
import { useApp } from "@/state/app-state";

/** Most phones (and some embedded browsers) have no inline PDF viewer: an iframe would stay blank. */
function canPreviewPdfInline(): boolean {
  if (typeof navigator === "undefined") return true;
  const flag = (navigator as Navigator & { pdfViewerEnabled?: boolean }).pdfViewerEnabled;
  return flag !== false;
}

const CLASS_SCOPE: Record<ExamId, { en: string; bn: string }> = {
  madhyamik: { en: "Class X only", bn: "শুধু দশম শ্রেণি" },
  hs: { en: "Class XII only", bn: "শুধু দ্বাদশ শ্রেণি" },
  wbjee: { en: "Class XI + XII", bn: "একাদশ + দ্বাদশ শ্রেণি" },
  neet: { en: "Class XI + XII", bn: "একাদশ + দ্বাদশ শ্রেণি" },
};

/**
 * Accessible modal that previews one (exam, subject)'s official syllabus PDF from the
 * cookie-protected /api/syllabus/pdf route, with Download and Open-in-new-tab links.
 * The iframe only mounts while the dialog is open, so closed dialogs fetch nothing.
 */
export function SyllabusPdfDialog({
  open,
  onOpenChange,
  examId,
  subjectId,
  syllabusMeta,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  examId: ExamId;
  subjectId: SubjectId;
  syllabusMeta?: SubjectSyllabusMeta | null;
}) {
  const { t, lang, bootstrap } = useApp();
  const bn = lang === "bn";
  const scope = syllabusMeta?.classScope ?? CLASS_SCOPE[examId][bn ? "bn" : "en"];
  const heading = [examName(bootstrap, examId, lang), subjectName(bootstrap, subjectId, lang), scope].filter(Boolean).join(" · ");
  const viewUrl = syllabusPdfUrl(examId, subjectId);
  const downloadUrl = syllabusPdfUrl(examId, subjectId, true);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-chalkboard/45 backdrop-blur-[1px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed inset-x-2 top-2 bottom-2 z-50 flex flex-col overflow-hidden rounded-[14px] border border-line-2 bg-paper-sheet shadow-[var(--shadow-float)] outline-none sm:inset-x-6 sm:top-6 sm:bottom-6 lg:inset-x-[max(1.5rem,calc((100vw-1100px)/2))]"
          aria-describedby="syllabus-pdf-desc"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-background/80 px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-[1_1_260px]">
              <span className="marginalia inline-flex items-center gap-1.5">
                <FileText className="size-3.5 text-primary" aria-hidden="true" />
                {t("syllabusTitle")}
              </span>
              <Dialog.Title className="font-editorial mt-0.5 text-lg leading-tight font-semibold tracking-[-0.015em] [overflow-wrap:anywhere]">
                {heading}
              </Dialog.Title>
              <Dialog.Description id="syllabus-pdf-desc" className="mt-0.5 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                {syllabusMeta?.sourcePaperLabel
                  ? syllabusMeta.sourcePaperLabel.split(" — ")[0]
                  : bn
                    ? "বোর্ড / পরীক্ষা পরিচালকের সরকারি সিলেবাস থেকে নেওয়া অংশ।"
                    : "Extract of the board's / examining body's official syllabus."}
              </Dialog.Description>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm" className="h-8 bg-white text-xs">
                <a href={downloadUrl} download>
                  <Download className="size-3.5" aria-hidden="true" />
                  {t("downloadPdf")}
                </a>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-8 bg-white text-xs">
                <a href={viewUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  {t("openNewTab")}
                </a>
              </Button>
              <Dialog.Close asChild>
                <Button variant="ghost" size="sm" className="h-8 px-2" aria-label={bn ? "বন্ধ করুন" : "Close"}>
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </div>
          </div>
          <div className="min-h-0 flex-1 bg-paper-2 p-2 sm:p-3">
            {open &&
              (canPreviewPdfInline() ? (
                <iframe
                  key={viewUrl}
                  src={viewUrl}
                  title={heading}
                  className="size-full rounded-[10px] border border-border bg-white"
                />
              ) : (
                <div className="grid size-full place-items-center rounded-[10px] border border-dashed border-line-2 bg-white p-6 text-center">
                  <div className="max-w-[34ch]">
                    <MonitorSmartphone className="mx-auto size-8 text-primary" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                      {bn ? "এই ব্রাউজারে PDF এখানে দেখা যাচ্ছে না।" : "This browser can't preview PDFs inside the page."}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {bn ? "নতুন ট্যাবে খুলুন বা ডাউনলোড করুন।" : "Open it in a new tab or download it instead."}
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <Button asChild size="sm" className="h-9">
                        <a href={viewUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                          {t("openNewTab")}
                        </a>
                      </Button>
                      <Button asChild variant="outline" size="sm" className="h-9 bg-white">
                        <a href={downloadUrl} download>
                          <Download className="size-3.5" aria-hidden="true" />
                          {t("downloadPdf")}
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** "View Syllabus PDF" + "Download (.pdf)" button pair that owns its dialog. */
export function SyllabusPdfButtons({
  examId,
  subjectId,
  syllabusMeta,
  compact = false,
}: {
  examId: ExamId | null | undefined;
  subjectId: SubjectId | null | undefined;
  syllabusMeta?: SubjectSyllabusMeta | null;
  compact?: boolean;
}) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  if (!examId || !subjectId) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button type="button" variant="outline" size="xs" className="h-8 bg-white px-2.5 text-xs" onClick={() => setOpen(true)}>
        <FileText className="size-3.5 text-primary" aria-hidden="true" />
        {t("viewSyllabus")}
      </Button>
      <Button asChild variant="outline" size="xs" className="h-8 bg-white px-2.5 text-xs">
        <a href={syllabusPdfUrl(examId, subjectId, true)} download aria-label={t("downloadPdf")}>
          <Download className="size-3.5" aria-hidden="true" />
          {compact ? <span className="hidden sm:inline">{t("downloadPdf")}</span> : t("downloadPdf")}
        </a>
      </Button>
      <SyllabusPdfDialog open={open} onOpenChange={setOpen} examId={examId} subjectId={subjectId} syllabusMeta={syllabusMeta} />
    </div>
  );
}
