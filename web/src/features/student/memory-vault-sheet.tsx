import NumberFlow from "@number-flow/react";
import { AlertTriangle, ChevronDown, History, Loader2, RotateCcw, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Tabs } from "radix-ui";
import { Drawer } from "vaul";
import { Empty, ErrorBanner, ItemCard, Tag } from "@/components/bits";
import { JourneyTimeline } from "@/components/journey-timeline";
import { MemoryText } from "@/components/memory-text";
import { RetentionMeter } from "@/components/retention-meter";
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
import { ApiError, api, fetchMemoryHistory } from "@/lib/api";
import { errorMessage, localDigits, shortDate, useMediaQuery } from "@/lib/helpers";
import { fill, humanizeMemory, trapTitle } from "@/lib/humanize";
import type { I18nKey } from "@/lib/i18n";
import type { CorrectResponse, GeniffyStatus, InspectedMemory, Inspection, MemoryHistoryResponse, MemoryVersion, UiMisconception } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";
import { MemoryQuery } from "./memory-query";

/** Geniffy's extraction states; "waiting" is its word for not started yet. Anything else is shown as sent. */
const SOURCE_STATUS: Record<string, I18nKey> = {
  learned: "vaultStatusLearned",
  reading: "vaultStatusReading",
  waiting: "vaultStatusPending",
  pending: "vaultStatusPending",
  failed: "vaultStatusFailed",
};

const ENGINE: Record<string, string> = {
  gemini: "Adaptive Tutor (Gemini)",
  openai: "Adaptive Tutor (OpenAI)",
  "adaptive-local": "Smart Bilingual Engine (EN / বাংলা)",
};

const TABS = [
  { id: "memories", label: "vaultTabMemories" },
  { id: "journey", label: "vaultTabJourney" },
  { id: "ask", label: "vaultTabAsk" },
] as const satisfies ReadonlyArray<{ id: string; label: I18nKey }>;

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
  const { setGeniffy, llmMode, t, lang, bootstrap, sessionDate } = useApp();
  /** Sources are titled by code ("Attempt on quad_2"), so the fixed part is translated and the id is named. */
  const sourceTitle = (title: string) => {
    const [, kind, id] = /^(Attempt on|Mastered|Teacher observation:)\s+(\S+)$/.exec(title) ?? [];
    if (!kind || !id) return humanizeMemory(title, bootstrap, lang);
    const key = kind === "Attempt on" ? "vaultTitleAttempt" : kind === "Mastered" ? "vaultTitleMastered" : "vaultTitleObservation";
    return fill(t(key), { x: humanizeMemory(id, bootstrap, lang) });
  };
  const wide = useMediaQuery("(min-width: 900px)");
  const [data, setData] = useState<Inspection | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [loading, setLoading] = useState(false);
  /** bumped after Forget Me so an answer from the erased space doesn't stay on screen */
  const [queryKey, setQueryKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<Inspection>(`/api/memory/inspect?date=${sessionDate}`);
      setData(d);
      setGeniffy(d.geniffyStatus);
      setNote((prev) => (prev?.kind === "err" ? null : prev));
    } catch (err) {
      setNote({ kind: "err", text: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [setGeniffy, sessionDate]);

  useEffect(() => {
    if (open) {
      setNote(null);
      void load();
    }
  }, [open, studentId, load]);

  const handleForgetInside = async () => {
    await onForget();
    setQueryKey((k) => k + 1);
    await load();
  };

  const handleStatus = (geniffyStatus: GeniffyStatus) => {
    setGeniffy(geniffyStatus);
    setData((prev) => prev && { ...prev, geniffyStatus });
  };

  const g = data?.geniffy;
  const status = data?.geniffyStatus;
  const e = status?.lastError;
  const audit = e
    ? `${t("vaultLastError")}: ${e.op}${e.status ? ` · HTTP ${e.status}` : ""} · ${shortDate(e.at)}${g?.exportError ? ` · export: ${g.exportError}` : ""}`
    : status?.lastOkAt
      ? `${t("vaultLastSync")}: ${new Date(status.lastOkAt).toLocaleString()}`
      : t("vaultNoCalls");
  const name = data?.student.name ?? studentId;
  const space = data?.student.space ?? `student_${studentId}`;

  const active = data?.activeMemories ?? [];
  const clashes = data?.clashCount ?? 0;
  const retired = data?.retiredMemories ?? [];
  const localActive = data?.localMisconceptions.active ?? [];
  const localMastered = data?.localMisconceptions.mastered ?? [];

  const panel = "min-h-0 flex-1 overflow-auto overscroll-contain px-5 py-5 outline-none sm:px-6";
  const skeleton = (
    <div className="space-y-4" role="status" aria-label={t("vaultLoading")}>
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-44 w-full" />
    </div>
  );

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
              : "inset-x-0 bottom-0 h-[90dvh] rounded-t-2xl border-t border-line-2"
          )}
        >
          {!wide && <div aria-hidden="true" className="mx-auto mt-3 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-line-2" />}

          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 bg-paper px-5 pt-4 pb-3 sm:px-6">
            {/* min width: on phones the actions wrap below the title instead of squeezing it */}
            <div className="min-w-[min(100%,15rem)] flex-1">
              <Drawer.Title className="font-editorial text-xl font-semibold tracking-[-0.015em]">
                {t("tabMemory")} · {name}
              </Drawer.Title>
              <p className="mt-0.5 text-xs text-muted-foreground">{t("vaultDesc")}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-9" onClick={() => void load()} disabled={loading}>
                <RotateCcw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
                {t("vaultRefresh")}
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={forgetting}
                    className="min-h-9 border-danger-line bg-paper-sheet text-destructive hover:bg-destructive hover:text-white"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    {t("forgetMeBtn")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("vaultForgetTitle").replace("{name}", name)}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("vaultForgetBody").split("{space}")[0]}
                      <code className="font-mono">{space}</code>
                      {t("vaultForgetBody").split("{space}")[1]}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("vaultForgetKeep")}</AlertDialogCancel>
                    <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void handleForgetInside()}>
                      {t("vaultForgetConfirm").replace("{space}", space)}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onOpenChange(false)} aria-label={t("vaultClose")}>
                <X aria-hidden="true" />
              </Button>
            </div>
          </div>

          <Tabs.Root defaultValue="memories" className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-line-2 px-5 pb-3 sm:px-6">
              <Tabs.List
                aria-label={t("vaultTabs")}
                className="grid grid-cols-[auto_1fr_1fr] gap-1 rounded-[9px] border border-border bg-paper-2 p-0.5 sm:grid-cols-3"
              >
                {TABS.map((tab) => (
                  <Tabs.Trigger
                    key={tab.id}
                    value={tab.id}
                    className="min-h-8 cursor-pointer rounded-[7px] px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-[0_1px_2px_rgb(18_26_43/0.1)] sm:text-[0.82rem]"
                  >
                    {t(tab.label)}
                  </Tabs.Trigger>
                ))}
              </Tabs.List>
            </div>

            <div className="px-5 sm:px-6">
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
            </div>

            <Tabs.Content value="memories" className={panel}>
              {!data ? (
                loading && skeleton
              ) : (
                <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="min-w-0">
                    <ColumnTitle tone="terra" count={active.length}>
                      {t("vaultActiveTitle")}
                    </ColumnTitle>
                    <p className="text-sm text-muted-foreground">{t("vaultActiveHint")}</p>
                    {clashes > 0 && (
                      <div
                        role="status"
                        data-testid="clash-banner"
                        className="mt-3 flex items-start gap-2 rounded-[10px] border border-danger-line bg-danger-tint px-3.5 py-2.5 text-destructive"
                      >
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="tnum text-sm leading-snug font-bold">
                            {clashes === 1 ? t("clashBannerOne") : fill(t("clashBannerMany"), { n: localDigits(clashes, lang) })}
                          </p>
                          <p className="mt-0.5 text-xs leading-snug">{t("clashBannerHint")}</p>
                        </div>
                      </div>
                    )}
                    <div className="mt-3 flex flex-col gap-2">
                      {data && active.length === 0 && (
                        <Empty>{t(g?.configured ? "vaultActiveEmpty" : "vaultActiveOffline")}</Empty>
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
                            onStatus={handleStatus}
                          />
                        ))}
                      </AnimatePresence>
                      {localActive.length > 0 && <h4 className="eyebrow mt-3 text-muted-foreground">{t("vaultLocalActive")}</h4>}
                      {localActive.map((m) => (
                        <LocalMisconception key={m.misconceptionId} m={m} />
                      ))}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <ColumnTitle tone="emerald" count={retired.length + localMastered.length}>
                      {t("vaultRetiredTitle")}
                    </ColumnTitle>
                    <p className="text-sm text-muted-foreground">{t("vaultRetiredHint")}</p>
                    <div className="mt-3 flex flex-col gap-2">
                      {data && retired.length + localMastered.length === 0 && <Empty>{t("vaultRetiredEmpty")}</Empty>}
                      {/* the local tracker decides what is mastered, so its retention meters come first */}
                      {localMastered.map((m) => (
                        <LocalMisconception key={m.misconceptionId} m={m} mastered />
                      ))}
                      {retired.map((m) => (
                        <ItemCard key={m.id} accent="emerald" dashed>
                          <strong className="tnum min-w-0 text-sm">
                            {t("vaultArchivedNote")} · {m.saidAt ? shortDate(m.saidAt) : t("vaultDateUnknown")}
                          </strong>
                          <MemoryBody m={m} />
                          <Provenance m={m} />
                          <MemoryHistory memoryId={m.id} onStatus={handleStatus} />
                        </ItemCard>
                      ))}
                    </div>
                  </div>
                </div>


                <h3 className="mt-6 mb-2 flex flex-wrap items-baseline gap-2 text-sm font-bold">
                  {t("vaultSources")} <span className="text-xs font-medium text-muted-foreground">{t("vaultSourcesHint")}</span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {data && (g?.sources ?? []).length === 0 && <Empty className="sm:col-span-2">{t("vaultSourcesEmpty")}</Empty>}
                  {(g?.sources ?? []).map((s) => (
                    <ItemCard key={s.id} accent="line">
                      <div className="flex items-start justify-between gap-2">
                        <strong className="min-w-0 text-sm">{s.title ? sourceTitle(s.title) : s.id}</strong>
                        <Tag tone={s.status === "learned" ? "mastered" : s.status === "failed" ? "err" : "flight"}>
                          {SOURCE_STATUS[s.status] ? t(SOURCE_STATUS[s.status]!) : s.status}
                        </Tag>
                      </div>
                      <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-xs text-muted-foreground" data-testid="source-provenance">
                        <dt>{t("vaultSourceId")}</dt>
                        <dd className="font-mono text-foreground">{s.id}</dd>
                        {s.externalId && (
                          <>
                            <dt>{t("vaultExternalId")}</dt>
                            <dd className="font-mono text-foreground" title={s.externalId}>
                              {humanizeMemory(s.externalId, bootstrap, lang)}
                            </dd>
                          </>
                        )}
                        <dt>{t("vaultSaidAt")}</dt>
                        <dd className="tnum">{s.saidAt ? <time dateTime={s.saidAt}>{shortDate(s.saidAt)}</time> : t("vaultDateUnknown")}</dd>
                      </dl>
                    </ItemCard>
                  ))}
                </div>
                </>
              )}
            </Tabs.Content>

            <Tabs.Content value="journey" className={panel}>
              {!data ? (
                loading && skeleton
              ) : (
                <>
                  <h3 className="mb-2 flex flex-wrap items-baseline gap-2 text-sm font-bold">
                    {t("journeyTitle")} <span className="text-xs font-medium text-muted-foreground">{t("journeyHint")}</span>
                  </h3>
                  <div className="rounded-[12px] border border-border bg-white p-4">
                    <JourneyTimeline events={data.journey} />
                  </div>
                </>
              )}
            </Tabs.Content>

            {/* stays mounted, so an answer (or one still on its way) survives a look at the other tabs */}
            <Tabs.Content value="ask" forceMount className={cn(panel, "data-[state=inactive]:hidden")}>
              <MemoryQuery key={queryKey} tracker={data && { active: localActive.length, mastered: localMastered.length }} onStatus={handleStatus} />
              <h4 className="mt-5 mb-1.5 text-xs font-semibold text-muted-foreground">{t("vaultOverview")}</h4>
              <pre className="code-block">{g?.contextText ? <MemoryText text={g.contextText} /> : t(data ? "vaultEmpty" : "vaultLoading")}</pre>
              <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
                <Chip tone={g?.configured ? "ok" : "warn"}>{t(g ? (g.configured ? "vaultSynced" : "vaultSavedLocally") : "vaultChecking")}</Chip>
                <Chip>{ENGINE[data?.llmMode ?? llmMode]}</Chip>
                <span className="min-w-0 font-mono text-[0.7rem] text-muted-foreground [overflow-wrap:anywhere]">{data ? audit : ""}</span>
              </div>
            </Tabs.Content>

            {/* Straight from this server's Geniffy client; a dash means it has nothing to report */}
            <footer
              data-testid="vault-telemetry"
              aria-label={t("telemetryLabel")}
              className="shrink-0 border-t border-line-2 bg-paper-2 px-5 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:px-6"
            >
              <dl className="tnum flex flex-wrap items-baseline gap-x-4 gap-y-0.5 font-mono text-[0.68rem]">
                <Metric label={t("telSpace")}>{space}</Metric>
                <Metric label={t("telRegion")}>{(g?.configured && status?.region) || "—"}</Metric>
                <Metric label={t("telCalls")} title={t("vaultCallsHint")}>
                  {status?.calls ?? "—"}
                </Metric>
                <Metric label={t("telLatency")} title={status?.lastOp ?? undefined}>
                  {status?.lastLatencyMs != null ? `${status.lastLatencyMs} ms` : "—"}
                </Metric>
                {status?.lastRequestId && <Metric label={t("telError")}>{status.lastRequestId}</Metric>}
              </dl>
            </footer>
          </Tabs.Root>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function ActiveMemory({
  m,
  onCorrected,
  onNote,
  onStatus,
}: {
  m: InspectedMemory;
  onCorrected: (d: Inspection, text: string) => void;
  onNote: (n: Note) => void;
  onStatus: (s: GeniffyStatus) => void;
}) {
  const { t, sessionDate } = useApp();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const withId = (key: I18nKey) => t(key).replace("{id}", String(m.id));
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const correctionText = text.trim();
    if (!correctionText) return;
    setBusy(true);
    try {
      const res = await api<CorrectResponse>(`/api/memory/correct?date=${sessionDate}`, {
        method: "POST",
        body: JSON.stringify({ memoryId: m.id, correctionText }),
      });
      onCorrected(res.inspection, withId("vaultCorrected"));
      toast.success(t("vaultCorrectedToast"), { description: withId("vaultCorrectedToastSub") });
    } catch (err) {
      const body = err instanceof ApiError ? (err.body as Partial<CorrectResponse> | null) : null;
      if (body?.inspection) onCorrected(body.inspection, "");
      onNote(body?.result?.missing ? { kind: "warn", text: withId("vaultMemoryMissing") } : { kind: "err", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25 }}>
      <ItemCard className={cn(m.clash && "border-destructive/45 bg-danger-tint/50")}>
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1" data-clash={m.clash || undefined}>
          <strong className="tnum flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
            {t("vaultActiveNote")} · {m.saidAt ? shortDate(m.saidAt) : t("vaultDateUnknown")}
            {m.clash && (
              <Tag tone="err">
                <AlertTriangle className="size-3" aria-hidden="true" />
                {t("clashBadge")}
              </Tag>
            )}
          </strong>
          <Button
            type="button"
            variant={m.clash ? "outline" : "ghost"}
            size="xs"
            className={cn(m.clash && "border-danger-line bg-white text-destructive hover:bg-destructive hover:text-white")}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
          >
            {t(m.clash ? "clashResolveBtn" : "vaultCorrectBtn")}
          </Button>
        </div>
        <MemoryBody m={m} wash />
        <Provenance m={m} />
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
                  aria-label={withId("vaultCorrectLabel")}
                  placeholder={t("vaultCorrectPlaceholder")}
                  className="w-full resize-y rounded-[9px] border border-line-2 bg-white px-3 py-2 text-sm focus:border-ring focus:ring-[3px] focus:ring-ring/30 focus:outline-none"
                />
                <Button type="submit" size="sm" className="self-end" disabled={busy || !text.trim()}>
                  {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
                  {t("vaultCorrectSave")}
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
        {/* a changed status means a changed lineage, so an open list never outlives it */}
        <MemoryHistory key={m.status} memoryId={m.id} onStatus={onStatus} />
      </ItemCard>
    </motion.div>
  );
}

/** The versions Geniffy links to one memory, read from the student's own space each time it is opened. */
function MemoryHistory({ memoryId, onStatus }: { memoryId: number; onStatus: (s: GeniffyStatus) => void }) {
  const { t, lang } = useApp();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<MemoryHistoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const load = async () => {
    request.current?.abort();
    const ctrl = new AbortController();
    request.current = ctrl;
    setData(null);
    setError(null);
    try {
      const res = await fetchMemoryHistory(memoryId, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setData(res);
      onStatus(res.geniffyStatus);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setError(err instanceof ApiError && err.status === 404 ? fill(t("vaultMemoryMissing"), { id: memoryId }) : t("historyError"));
    }
  };

  const toggle = () => {
    if (open) request.current?.abort();
    else void load();
    setOpen(!open);
  };

  // Geniffy usually lists the memory itself too, but not always, so it is added when missing
  const others = data?.history.filter((v) => v.id !== memoryId) ?? [];
  const versions = data ? (others.length === data.history.length ? [...others, data.memory] : data.history) : [];

  return (
    <div className="mt-1" data-testid="memory-history">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={listId}
        className="-ml-1 inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-[6px] px-1 text-xs font-semibold text-ink-2 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
      >
        <History className="size-3.5" aria-hidden="true" />
        {t(open ? "historyHide" : "historyView")}
        <ChevronDown className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </button>
      <div id={listId} aria-live="polite">
        {open &&
          (error ? (
            <ErrorBanner message={error} onRetry={() => void load()} retryLabel={t("retryBtn")} className="mt-1 gap-2 px-3 py-2 text-xs" />
          ) : !data ? (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              {t("historyLoading")}
            </p>
          ) : others.length === 0 ? (
            <p className="mt-1 text-xs text-muted-foreground">{t("historyNone")}</p>
          ) : (
            <>
              <p className="tnum mt-1 text-[0.7rem] text-muted-foreground">
                {fill(t("historyCount"), { n: localDigits(others.length, lang), ms: localDigits(data.latencyMs, lang) })}
              </p>
              <ol aria-label={fill(t("historyFor"), { id: memoryId })} className="mt-1.5 ml-1.5 flex flex-col gap-2.5 border-l-2 border-line-2 pl-3.5">
                {versions.map((v) => (
                  <HistoryVersion key={v.id} v={v} self={v.id === memoryId} />
                ))}
              </ol>
            </>
          ))}
      </div>
    </div>
  );
}

/** Labelled from the version's own Geniffy status, which is also shown word for word. */
function HistoryVersion({ v, self }: { v: MemoryVersion; self: boolean }) {
  const { t } = useApp();
  return (
    <li className="relative min-w-0" data-version={v.id} data-self={self || undefined}>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1.5 -left-[20px] size-2.5 rounded-full border-2 border-white",
          v.clash ? "bg-destructive" : v.active ? "bg-emerald" : "bg-faint"
        )}
      />
      <div className="flex flex-wrap items-center gap-1.5">
        <Tag tone={v.clash ? "err" : v.active ? "mastered" : "neutral"}>{t(v.clash ? "clashBadge" : v.active ? "historyCurrent" : "historySuperseded")}</Tag>
        {self && <span className="text-[0.69rem] font-bold text-foreground">{t("historyThis")}</span>}
        <span className="tnum font-mono text-[0.68rem] text-muted-foreground">
          #{v.id}
          {v.status && ` · ${v.status}`} · {v.saidAt ? <time dateTime={v.saidAt}>{shortDate(v.saidAt)}</time> : t("vaultDateUnknown")}
        </span>
      </div>
      <p className={cn("mt-0.5 text-xs leading-relaxed", v.active ? "text-foreground" : "text-muted-foreground")}>
        <MemoryText text={v.text} />
      </p>
      {v.quote && (
        <p className={cn("text-xs text-muted-foreground", !/[\u0980-\u09FF]/.test(v.quote) && "italic")}>
          “<MemoryText text={v.quote} />”
        </p>
      )}
    </li>
  );
}

/** A memory and the words it was learned from, readable: no internal ids or bracket markers. */
function MemoryBody({ m, wash }: { m: InspectedMemory; wash?: boolean }) {
  return (
    <>
      <span className="text-sm">
        <MemoryText text={m.text} />
      </span>
      {m.quote && (
        <span className={cn("text-sm text-muted-foreground", !/[\u0980-\u09FF]/.test(m.quote) && "italic")}>
          <span className={cn(wash && "mistake-wash")}>
            “<MemoryText text={m.quote} />”
          </span>
        </span>
      )}
    </>
  );
}

/** Where a memory comes from, using only fields the API returned: its id, kind / status, and source id. */
function Provenance({ m }: { m: InspectedMemory }) {
  const { t } = useApp();
  const badge = "rounded-[5px] border border-border bg-paper-2 px-1.5 py-px [overflow-wrap:anywhere]";
  const kindAndStatus = [m.kind, m.status].filter(Boolean).join(" · ");
  return (
    <div className="mt-1 flex flex-wrap gap-1 font-mono text-[0.68rem] text-muted-foreground" data-testid="memory-provenance">
      <span className={badge}>
        {t("vaultMemoryId")} #{m.id}
      </span>
      {kindAndStatus && <span className={badge}>{kindAndStatus}</span>}
      {m.sourceId && (
        <span className={badge}>
          {t("vaultSourceId")} {m.sourceId}
        </span>
      )}
    </div>
  );
}

function LocalMisconception({ m, mastered }: { m: UiMisconception; mastered?: boolean }) {
  const { bootstrap, lang, t } = useApp();
  const title = trapTitle(m.misconceptionId, bootstrap, lang);
  return (
    <ItemCard accent={mastered ? "emerald" : "terra"} dashed={mastered}>
      <strong className="text-sm">{mastered ? `✓ ${title}` : title}</strong>
      <span className="tnum text-sm text-muted-foreground">
        {mastered
          ? t("vaultLocalMastered").replace("{date}", m.masteredDate || "")
          : t("vaultLocalStreak").replace("{streak}", `${m.streak}/${m.required || 2}`).replace("{date}", m.firstSeenDate)}
      </span>
      {m.retention && <RetentionMeter retention={m.retention} />}
    </ItemCard>
  );
}

function ColumnTitle({ tone, count, children }: { tone: "terra" | "emerald"; count: number; children: React.ReactNode }) {
  return (
    <h3 className={cn("font-editorial mb-2 flex items-center gap-2 border-b-2 pb-2 text-base font-semibold", tone === "terra" ? "border-amber" : "border-emerald")}>
      {children}
      <Tag tone={tone === "terra" ? "active" : "mastered"}>
        <NumberFlow value={count} />
      </Tag>
    </h3>
  );
}

function Metric({ label, title, children }: { label: string; title?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-baseline gap-1.5" title={title}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold text-foreground [overflow-wrap:anywhere]">{children}</dd>
    </div>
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
