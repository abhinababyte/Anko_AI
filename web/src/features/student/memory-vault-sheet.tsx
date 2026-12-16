import NumberFlow from "@number-flow/react";
import { Loader2, RotateCcw, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Drawer } from "vaul";
import { Empty, ErrorBanner, ItemCard, Tag } from "@/components/bits";
import { Skeleton } from "@/components/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";
import { errorMessage, shortDate, useMediaQuery } from "@/lib/helpers";
import type { CorrectResponse, InspectedMemory, Inspection, UiMisconception } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const ENGINE: Record<string, string> = {
  gemini: "Adaptive Tutor (Gemini)",
  openai: "Adaptive Tutor (OpenAI)",
  "adaptive-local": "Smart Bilingual Engine (EN / বাংলা)",
};

type Note = { kind: "ok" | "warn" | "err"; text: string } | null;

export function MemoryVaultSheet({
  open,
  onOpenChange,
  studentId,
  onForget,
  forgetting,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string;
  onForget: () => Promise<void>;
  forgetting: boolean;
}) {
  const { setGeniffy, llmMode } = useApp();
  const wide = useMediaQuery("(min-width: 900px)");
  const [data, setData] = useState<Inspection | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<Inspection>("/api/memory/inspect");
      setData(d);
      setGeniffy(d.geniffyStatus);
      setNote((prev) => (prev?.kind === "err" ? null : prev));
    } catch (err) {
      setNote({ kind: "err", text: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [setGeniffy]);

  useEffect(() => {
    if (open) {
      setNote(null);
      void load();
    }
  }, [open, studentId, load]);

  const handleForgetInside = async () => {
    await onForget();
    await load();
  };

  const g = data?.geniffy;
  const status = data?.geniffyStatus;
  const e = status?.lastError;
  const audit = e
    ? `Last error: ${e.op}${e.status ? ` · HTTP ${e.status}` : ""}${e.requestId ? ` · X-Request-ID ${e.requestId}` : ""} · ${shortDate(e.at)}${g?.exportError ? ` · export: ${g.exportError}` : ""}`
    : status?.lastOkAt
      ? `Last sync: ${new Date(status.lastOkAt).toLocaleString()}`
      : "No remote calls yet.";

  const active = data?.activeMemories ?? [];
  const retired = data?.retiredMemories ?? [];
  const localActive = data?.localMisconceptions.active ?? [];
  const localMastered = data?.localMisconceptions.mastered ?? [];

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction={wide ? "right" : "bottom"}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-chalkboard/40 backdrop-blur-[1px]" />
        <Drawer.Content
          aria-describedby={undefined}
          className={cn(
            "fixed z-50 flex flex-col bg-paper shadow-[var(--shadow-float)] outline-none",
            wide
              ? "inset-y-0 right-0 w-[min(780px,92vw)] border-l border-line-2"
              : "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl border-t border-line-2"
          )}
        >
          {!wide && <div aria-hidden="true" className="mx-auto mt-3 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-line-2" />}

          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-2 bg-paper-2 px-5 py-4 sm:px-6">
            {/* min width: on phones the actions wrap below the title instead of squeezing it */}
            <div className="min-w-[min(100%,15rem)] flex-1">
              <Drawer.Title className="font-editorial text-xl font-semibold tracking-[-0.015em]">
                Memory Vault · {data?.student.name ?? studentId}
              </Drawer.Title>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Inspect what Shikkhok remembers from your past sessions, correct any detail, or erase your history.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-9" onClick={() => void load()} disabled={loading}>
                <RotateCcw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
                Refresh
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={forgetting}
                    className="min-h-9 border-[#FECACA] bg-paper-sheet text-destructive hover:bg-destructive hover:text-white"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Forget Me
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Forget {data?.student.name ?? studentId}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently erases the space <code className="font-mono">{data?.student.space ?? `student_${studentId}`}</code> and this student's local history.
                      The shared batch syllabus is not touched. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep memory</AlertDialogCancel>
                    <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void handleForgetInside()}>
                      Erase {data?.student.space ?? `student_${studentId}`}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onOpenChange(false)} aria-label="Close memory vault">
                <X aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-auto overscroll-contain px-5 py-5 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6">
            <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-border bg-paper-2 px-3 py-2.5" aria-live="polite">
              <Chip>
                Personal Workspace · {data?.student.name ?? studentId}
              </Chip>
              <Chip tone={g?.configured ? "ok" : "warn"}>
                {g ? (g.configured ? `Synced${status?.region ? ` (${status.region})` : ""}` : "Saved locally") : "Checking…"}
              </Chip>
              <Chip>{ENGINE[data?.llmMode ?? llmMode]}</Chip>
              <span className="min-w-0 font-mono text-[0.7rem] text-muted-foreground [overflow-wrap:anywhere]">{data ? audit : ""}</span>
            </div>

            <AnimatePresence>
              {note && (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4"
                >
                  {note.kind === "err" ? (
                    <ErrorBanner message={note.text} onRetry={() => void load()} />
                  ) : (
                    <p
                      className={cn(
                        "rounded-[10px] px-3.5 py-2.5 text-sm font-semibold",
                        note.kind === "ok" && "bg-emerald-tint text-emerald",
                        note.kind === "warn" && "bg-amber-tint text-amber"
                      )}
                    >
                      {note.text}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {loading && !data ? (
              <div className="mt-5 space-y-4">
                <Skeleton className="h-28 w-full" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Skeleton className="h-44 w-full" />
                  <Skeleton className="h-44 w-full" />
                </div>
              </div>
            ) : (
              <>
                <h3 className="mt-5 mb-2 text-sm font-bold text-foreground">Memory Summary</h3>
                <pre className="code-block">{g?.contextText || (data ? "(empty)" : "Loading…")}</pre>

                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="min-w-0">
                    <ColumnTitle tone="terra" count={active.length}>
                      Active Memories
                    </ColumnTitle>
                    <p className="text-sm text-muted-foreground">
                      Used to personalize your questions. Something off? Update or retire it below.
                    </p>
                    <div className="mt-3 flex flex-col gap-2">
                      {data && active.length === 0 && (
                        <Empty>
                          {g?.configured
                            ? "No active cloud memories yet (extraction takes ~15–45 s after saving an attempt)."
                            : "Cloud memory key is not configured. The local tracker below holds this session's records."}
                        </Empty>
                      )}
                      <AnimatePresence initial={false}>
                        {active.map((m) => (
                          <ActiveMemory
                            key={m.id}
                            m={m}
                            onCorrected={(d, text) => {
                              setData(d);
                              if (text) setNote({ kind: "ok", text });
                            }}
                            onNote={setNote}
                          />
                        ))}
                      </AnimatePresence>
                      {localActive.length > 0 && <h4 className="eyebrow mt-3 text-muted-foreground">Local tracker — still active</h4>}
                      {localActive.map((m) => (
                        <LocalMisconception key={m.misconceptionId} m={m} />
                      ))}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <ColumnTitle tone="emerald" count={retired.length + localMastered.length}>
                      Mastered &amp; Retired History
                    </ColumnTitle>
                    <p className="text-sm text-muted-foreground">Excluded from future drills, kept as an audit trail.</p>
                    <div className="mt-3 flex flex-col gap-2">
                      {data && retired.length + localMastered.length === 0 && <Empty>Nothing retired yet.</Empty>}
                      {retired.map((m) => (
                        <ItemCard key={m.id} accent="emerald" dashed>
                          <div className="flex items-start justify-between gap-2">
                            <strong className="tnum min-w-0 text-sm">
                              Archived Note · {shortDate(m.saidAt)}
                            </strong>
                            <Tag tone="mastered">{m.status || "retired"}</Tag>
                          </div>
                          <span className="text-sm">{m.text}</span>
                          {m.quote && <span className="text-sm text-muted-foreground italic">“{m.quote}”</span>}
                        </ItemCard>
                      ))}
                      {localMastered.map((m) => (
                        <LocalMisconception key={m.misconceptionId} m={m} mastered />
                      ))}
                    </div>
                  </div>
                </div>

                <h3 className="mt-6 mb-2 flex flex-wrap items-baseline gap-2 text-sm font-bold">
                  Saved Sources <span className="text-xs font-medium text-muted-foreground">dates &amp; extraction status</span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {data && (g?.sources ?? []).length === 0 && <Empty className="sm:col-span-2">No sources recorded in this space yet.</Empty>}
                  {(g?.sources ?? []).map((s) => (
                    <ItemCard key={s.id} accent="line">
                      <div className="flex items-start justify-between gap-2">
                        <strong className="min-w-0 text-sm">{s.title || s.id}</strong>
                        <Tag tone={s.status === "learned" ? "mastered" : s.status === "failed" ? "err" : "flight"}>{s.status}</Tag>
                      </div>
                      <span className="tnum text-xs text-muted-foreground">
                        Logged · {shortDate(s.saidAt)}
                        {s.externalId ? ` · ${s.externalId}` : ""}
                      </span>
                    </ItemCard>
                  ))}
                </div>
              </>
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function ActiveMemory({ m, onCorrected, onNote }: { m: InspectedMemory; onCorrected: (d: Inspection, text: string) => void; onNote: (n: Note) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const correctionText = text.trim();
    if (!correctionText) return;
    setBusy(true);
    try {
      const res = await api<CorrectResponse>("/api/memory/correct", {
        method: "POST",
        body: JSON.stringify({ memoryId: m.id, correctionText }),
      });
      onCorrected(res.inspection, `Memory #${m.id} corrected — the wrong version is retired and kept in history.`);
      toast.success("Memory corrected", { description: `#${m.id} retired — kept in the audit trail` });
    } catch (err) {
      const body = err instanceof ApiError ? (err.body as Partial<CorrectResponse> | null) : null;
      if (body?.inspection) onCorrected(body.inspection, "");
      onNote(body?.result?.missing ? { kind: "warn", text: `Memory #${m.id} no longer exists in your space.` } : { kind: "err", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25 }}>
      <ItemCard>
        <div className="flex items-start justify-between gap-2">
          <strong className="tnum min-w-0 text-sm">
            Active Note · {shortDate(m.saidAt)}
          </strong>
          <Button type="button" variant="ghost" size="xs" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            Correct / Retire
          </Button>
        </div>
        <span className="text-sm">{m.text}</span>
        {m.quote && <span className="text-sm text-muted-foreground italic">“{m.quote}”</span>}
        <AnimatePresence initial={false}>
          {open && (
            <motion.form
              onSubmit={save}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-2 flex flex-col gap-2 rounded-lg bg-paper p-2.5">
                <textarea
                  autoFocus
                  rows={2}
                  maxLength={2000}
                  value={text}
                  onChange={(ev) => setText(ev.target.value)}
                  aria-label={`Correction for memory ${m.id}`}
                  placeholder="What is actually true? (this replaces the wrong memory)"
                  className="w-full resize-y rounded-[9px] border border-line-2 bg-white px-3 py-2 text-sm focus:border-primary focus:ring-[3px] focus:ring-primary/30 focus:outline-none"
                />
                <Button type="submit" size="sm" className="self-end" disabled={busy || !text.trim()}>
                  {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
                  Save correction
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </ItemCard>
    </motion.div>
  );
}

function LocalMisconception({ m, mastered }: { m: UiMisconception; mastered?: boolean }) {
  const { bootstrap, lang } = useApp();
  const def = bootstrap?.misconceptions[m.misconceptionId];
  const title = def ? (lang === "bn" ? def.titleBn : def.titleEn) : m.misconceptionId;
  return (
    <ItemCard accent={mastered ? "emerald" : "terra"} dashed={mastered}>
      <strong className="text-sm">{mastered ? `✓ ${title}` : title}</strong>
      <span className="tnum text-sm text-muted-foreground">
        {mastered ? `mastered ${m.masteredDate || ""} · local record` : `streak ${m.streak}/${m.required || 2} · first seen ${m.firstSeenDate} · local record`}
      </span>
    </ItemCard>
  );
}

function ColumnTitle({ tone, count, children }: { tone: "terra" | "emerald"; count: number; children: React.ReactNode }) {
  return (
    <h3 className={cn("font-editorial mb-2 flex items-center gap-2 border-b-2 pb-2 text-base font-semibold", tone === "terra" ? "border-amber" : "border-primary")}>
      {children}
      <Tag tone={tone === "terra" ? "active" : "mastered"}>
        <NumberFlow value={count} />
      </Tag>
    </h3>
  );
}

function Chip({ tone, children }: { tone?: "ok" | "warn"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border bg-paper-sheet px-2.5 py-0.5 text-xs font-semibold",
        tone === "ok" && "border-emerald-line text-emerald",
        tone === "warn" && "border-amber-line text-terra",
        !tone && "border-line-2"
      )}
    >
      {children}
    </span>
  );
}
