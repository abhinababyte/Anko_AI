import NumberFlow from "@number-flow/react";
import { ChevronDown, Download, Printer, RefreshCw, RotateCcw, UploadCloud, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Drawer } from "vaul";
import { Empty, ItemCard, SectionTitle, Tag } from "@/components/bits";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { api, asUser, postJson } from "@/lib/api";
import { errorMessage, useMediaQuery } from "@/lib/helpers";
import type { Drilldown, Lang, SyllabusUpload, SyncResponse, TeacherOverview, Worksheet } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const TEACHER = "teacher";

export function TeacherTab() {
  const { t, lang, setGeniffy } = useApp();
  const [overview, setOverview] = useState<TeacherOverview | null>(null);
  const [filter, setFilter] = useState("all");
  const [wsLang, setWsLang] = useState<Lang>("en");
  const [worksheet, setWorksheet] = useState<Worksheet | null>(null);
  const [drillId, setDrillId] = useState<string | null>(null);
  const [drill, setDrill] = useState<Drilldown | null>(null);
  const [syncStatus, setSyncStatus] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wide = useMediaQuery("(min-width: 1024px)");

  const applyOverview = useCallback(
    (o: TeacherOverview) => {
      setOverview(o);
      setGeniffy(o.geniffyStatus);
    },
    [setGeniffy]
  );

  const loadOverview = useCallback(async () => {
    try {
      applyOverview(await asUser(TEACHER, () => api<TeacherOverview>(`/api/teacher/batch?lang=${lang}`)));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [lang, applyOverview]);

  const loadWorksheet = useCallback(async (l: Lang) => {
    try {
      setWorksheet(await asUser(TEACHER, () => api<Worksheet>(`/api/teacher/worksheet?lang=${l}`)));
    } catch (err) {
      toast.error("Worksheet failed to load", { description: errorMessage(err) });
    }
  }, []);

  const loadDrill = useCallback(async (id: string) => {
    try {
      setDrill(await asUser(TEACHER, () => api<Drilldown>(`/api/teacher/student/${encodeURIComponent(id)}`)));
    } catch (err) {
      toast.error("Could not load the student", { description: errorMessage(err) });
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);
  useEffect(() => {
    void loadWorksheet(wsLang);
  }, [wsLang, loadWorksheet]);
  useEffect(() => {
    if (drillId) void loadDrill(drillId);
    else setDrill(null);
  }, [drillId, loadDrill]);

  const sync = async () => {
    setSyncing(true);
    setSyncStatus("Syncing cohort from Geniffy (3 students at a time)…");
    try {
      const res = await asUser(TEACHER, () => postJson<SyncResponse>("/api/teacher/sync", { lang }));
      if (res.sync.skipped) {
        setSyncStatus(`Sync skipped: ${res.sync.reason}. Showing the local cohort cache.`);
        toast("Sync skipped", { description: res.sync.reason });
      } else {
        const count = (k: string) => res.sync.results.filter((r) => r.status === k).length;
        setSyncStatus(`Synced: ${count("refreshed")} refreshed from Geniffy · ${count("kept_local")} kept local (empty space) · ${count("error")} errors.`);
        toast.success("Cohort synced from Geniffy", { description: `${count("refreshed")} students refreshed` });
      }
      applyOverview(res.overview);
      if (drillId) await loadDrill(drillId);
    } catch (err) {
      setSyncStatus(errorMessage(err));
      toast.error("Sync failed", { description: errorMessage(err) });
    } finally {
      setSyncing(false);
    }
  };

  const reopen = async (misconceptionId: string, note: string) => {
    if (!drill) return;
    try {
      const res = await asUser(TEACHER, () =>
        postJson<{ observation: { memoryStatus: string }; student: Drilldown }>("/api/teacher/reopen", { studentId: drill.profile.id, misconceptionId, note })
      );
      setDrill(res.student);
      setSyncStatus(`Reopened ${misconceptionId} for ${res.student.profile.name} (memory: ${res.observation.memoryStatus}).`);
      toast("Misconception reopened", { description: `${res.student.profile.name} · ${misconceptionId} · memory: ${res.observation.memoryStatus}` });
      await loadOverview();
      await loadWorksheet(wsLang);
    } catch (err) {
      toast.error("Reopen failed", { description: errorMessage(err) });
    }
  };

  const ranked = overview?.rankedMisconceptions ?? [];
  const rows = ranked.filter((r) => filter === "all" || r.misconception.id === filter);
  const drillPanel = drill && <DrillPanel drill={drill} onClose={() => setDrillId(null)} onReopen={reopen} />;

  return (
    <div>
      <div className="print-hide">
        <KpiStrip overview={overview} />

        {error && <p className="mb-4 rounded-[10px] bg-[#fbe8eb] px-4 py-3 text-sm font-semibold text-destructive">{error}</p>}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="min-w-0 rounded-[14px] border bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
            <SectionTitle eyebrow="Staffroom · grouped by mistake, not marks" title={t("teacherBatchTitle")}>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="bg-white" onClick={() => void loadOverview()}>
                  <RotateCcw aria-hidden="true" />
                  Refresh Batch Radar
                </Button>
                <Button onClick={sync} disabled={syncing}>
                  <RefreshCw className={cn(syncing && "animate-spin")} aria-hidden="true" />
                  Sync from Geniffy
                </Button>
              </div>
            </SectionTitle>
            <p className="mt-1 max-w-[62ch] text-sm text-muted-foreground">{t("teacherBatchSubtitle")}</p>
            {syncStatus && (
              <p role="status" className="mt-3 rounded-lg bg-paper px-3 py-2 text-sm text-muted-foreground">
                {syncStatus}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by misconception">
              {[{ id: "all", label: "All" }, ...ranked.map((r) => ({ id: r.misconception.id, label: `${r.misconception.topic} (${r.activeStudents.length})` }))].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={filter === o.id}
                  onClick={() => setFilter(o.id)}
                  className={cn(
                    "tnum relative cursor-pointer rounded-full border px-3 py-1 text-[0.8rem] font-semibold transition-colors",
                    filter === o.id ? "border-foreground text-white" : "border-line-2 bg-white text-ink-2 hover:border-ink-2"
                  )}
                >
                  {filter === o.id && <motion.span layoutId="radar-filter" className="absolute inset-0 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span className="relative">{o.label}</span>
                </button>
              ))}
            </div>

            <motion.div layout className="mt-4 flex flex-col gap-2.5">
              {overview && rows.length === 0 && <Empty>No batch misconceptions yet.</Empty>}
              <AnimatePresence initial={false}>
                {rows.map((row, i) => (
                  <motion.article
                    key={row.misconception.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.03 }}
                    className="relative flex min-w-0 flex-col gap-2 rounded-[12px] border bg-white py-3.5 pr-4 pl-[18px] before:absolute before:top-3 before:bottom-3 before:-left-px before:w-[3px] before:rounded-r before:bg-terra"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <strong className="min-w-0 text-[0.98rem]">
                        <span className="tnum mr-1.5 text-faint">#{ranked.indexOf(row) + 1}</span>
                        {lang === "bn" ? row.misconception.titleBn : row.misconception.titleEn}
                      </strong>
                      <Tag tone="active">
                        {row.activeStudents.length} active · {row.totalWrongAttempts} wrong
                      </Tag>
                    </div>
                    <p className="text-sm text-muted-foreground">{lang === "bn" ? row.misconception.explanationBn : row.misconception.explanationEn}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {row.activeStudents.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setDrillId(st.id)}
                          className="flex max-w-full min-w-0 cursor-pointer flex-col items-start gap-px rounded-[9px] border border-transparent bg-paper px-2.5 py-1.5 text-left text-[0.78rem] text-ink-2 transition-[background-color,border-color,transform] hover:border-line-2 hover:bg-white active:scale-[0.98]"
                        >
                          <strong className="tnum text-foreground">
                            {st.name} · {st.wrongCount}×
                          </strong>
                          <span className="text-muted-foreground italic [overflow-wrap:anywhere]">“{st.lastReasoning}”</span>
                          <span className="text-[0.64rem] font-bold tracking-wide text-faint">
                            {st.reasoningStyle === "banglish" ? "Banglish" : st.reasoningStyle === "bn" ? "বাংলা" : "EN"}
                          </span>
                        </button>
                      ))}
                      {row.masteredStudents.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setDrillId(st.id)}
                          className="tnum cursor-pointer rounded-[9px] bg-emerald-tint px-2.5 py-1.5 text-left text-[0.78rem] font-semibold text-emerald transition-transform active:scale-[0.98]"
                        >
                          ✓ {st.name} (mastered {st.masteredDate || ""})
                        </button>
                      ))}
                    </div>
                    {row.syllabusLine && <p className="border-t pt-2 text-sm text-muted-foreground">Syllabus: {row.syllabusLine}</p>}
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>
          </section>

          <div className="flex min-w-0 flex-col gap-4">
            {wide && (
              <AnimatePresence>
                {drillPanel && (
                  <motion.section
                    key="drill"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ type: "spring", stiffness: 320, damping: 30 }}
                    className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-auto overscroll-contain rounded-[14px] border bg-white p-5 shadow-[var(--shadow-card)]"
                    aria-label="Student drill-down"
                  >
                    {drillPanel}
                  </motion.section>
                )}
              </AnimatePresence>
            )}
            <PlanCard overview={overview} />
            <SyllabusCard overview={overview} onUploaded={loadOverview} />
          </div>
        </div>
      </div>

      {!wide && (
        <Drawer.Root open={Boolean(drillId)} onOpenChange={(o) => !o && setDrillId(null)}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-40 bg-foreground/40" />
            <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[86dvh] flex-col rounded-t-2xl border-t bg-white outline-none" aria-describedby={undefined}>
              <div aria-hidden="true" className="mx-auto mt-3 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-line-2" />
              <Drawer.Title className="sr-only">{drill?.profile.name ?? "Student"}</Drawer.Title>
              <div className="overflow-auto overscroll-contain px-5 pt-2 pb-[max(20px,env(safe-area-inset-bottom))]">{drillPanel ?? <p className="py-8 text-center text-muted-foreground">Loading…</p>}</div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      )}

      <WorksheetCard worksheet={worksheet} wsLang={wsLang} setWsLang={setWsLang} />
    </div>
  );
}

function KpiStrip({ overview }: { overview: TeacherOverview | null }) {
  const { lang, geniffy } = useApp();
  const m = overview?.metrics;
  const s = overview?.syllabus;
  const syllabusTitle = !s ? "–" : s.loaded ? `Loaded (${s.sourceCount} source${s.sourceCount === 1 ? "" : "s"})` : s.groundedIn === "local_syllabus_file" ? "Local file only" : "Not uploaded";
  const syllabusSub = !s
    ? ""
    : s.lastUpload
      ? `${s.lastUpload.reused ? "reused existing source" : "newly uploaded"} · ${s.lastUpload.filename}`
      : s.loaded
        ? "in batch_madhyamik_2026"
        : geniffy?.configured
          ? "not in Geniffy yet: use Load Syllabus below"
          : "add a Geniffy key to .env, then Load Syllabus";
  return (
    <div className="mb-6 grid grid-cols-2 overflow-hidden rounded-[14px] border bg-card lg:grid-cols-4" aria-live="polite">
      <Kpi label="Total Students" sub={m ? `${m.studentsWithActiveTraps} with active traps · ${m.masteredCount} mastered` : ""}>
        {m ? <NumberFlow value={m.totalStudents} /> : "–"}
      </Kpi>
      <Kpi label="Active Misconception Pods" sub="misconceptions with ≥1 student stuck" className="border-l">
        {m ? <NumberFlow value={m.activePods} /> : "–"}
      </Kpi>
      <Kpi label="Top Class Trap" sub={m?.topTrap ? `${m.topTrap.activeStudents} students active` : ""} small tone="terra" className="border-t lg:border-t-0 lg:border-l">
        {m?.topTrap ? (lang === "bn" ? m.topTrap.titleBn : m.topTrap.titleEn) : m ? "None" : "–"}
      </Kpi>
      <Kpi label="Batch Syllabus Status" sub={syllabusSub} small className="border-t border-l lg:border-t-0">
        {syllabusTitle}
      </Kpi>
    </div>
  );
}

function Kpi({ label, sub, children, small, tone, className }: { label: string; sub: string; children: ReactNode; small?: boolean; tone?: "terra"; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5 px-4 py-4 sm:px-5", className)}>
      <span className="eyebrow text-muted-foreground">{label}</span>
      <strong
        className={cn(
          "tnum [overflow-wrap:anywhere]",
          small ? "mt-1 text-base leading-snug font-bold" : "text-[1.9rem] leading-tight font-bold tracking-[-0.02em]",
          tone === "terra" && "text-terra"
        )}
      >
        {children}
      </strong>
      <span className="text-sm text-muted-foreground">{sub}</span>
    </div>
  );
}

function DrillPanel({ drill, onClose, onReopen }: { drill: Drilldown; onClose: () => void; onReopen: (id: string, note: string) => Promise<void> }) {
  const { lang } = useApp();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const style = { en: "English", bn: "বাংলা", banglish: "Banglish" }[drill.profile.reasoningStyle];
  return (
    <div>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="eyebrow mb-0.5 text-muted-foreground">Student drill-down</div>
          <h3 className="text-lg font-bold">{drill.profile.name}</h3>
          <p className="text-sm text-muted-foreground">
            {drill.profile.exam} · reasons in {style} · space {drill.profile.space}
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close student panel">
          <X aria-hidden="true" />
        </Button>
      </div>
      <label className="mt-3 flex flex-col gap-1.5 text-sm font-semibold text-ink-2">
        Teacher note for a reopen (optional, saved to the student's memory)
        <input
          className="h-10 w-full min-w-0 rounded-[9px] border border-line-2 bg-white px-3 text-sm font-medium focus:border-primary focus:ring-[3px] focus:ring-primary/30 focus:outline-none"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Made the same slip in today's class test"
        />
      </label>

      <h4 className="eyebrow mt-4 text-terra">Active</h4>
      <div className="mt-2 flex flex-col gap-2">
        {drill.active.length === 0 && <Empty>No active misconceptions.</Empty>}
        {drill.active.map((m) => (
          <ItemCard key={m.misconceptionId}>
            <strong className="text-sm">{lang === "bn" ? m.titleBn : m.titleEn}</strong>
            <span className="tnum text-sm text-muted-foreground">
              streak {m.streak}/{m.required} · {m.wrongCount} wrong · since {m.firstSeenDate}
            </span>
            {m.lastReasoning && <span className="text-sm text-muted-foreground italic">“{m.lastReasoning}”</span>}
          </ItemCard>
        ))}
      </div>

      <h4 className="eyebrow mt-4 text-emerald">Mastered</h4>
      <div className="mt-2 flex flex-col gap-2">
        {drill.mastered.length === 0 && <Empty>Nothing mastered yet.</Empty>}
        {drill.mastered.map((m) => (
          <ItemCard key={m.misconceptionId} accent="emerald">
            <div className="flex items-start justify-between gap-2">
              <strong className="min-w-0 text-sm">✓ {lang === "bn" ? m.titleBn : m.titleEn}</strong>
              <Button
                size="xs"
                variant="outline"
                className="border-[#e9b8c0] bg-white text-destructive hover:bg-destructive hover:text-white"
                disabled={busy === m.misconceptionId}
                onClick={async () => {
                  setBusy(m.misconceptionId);
                  await onReopen(m.misconceptionId, note);
                  setNote("");
                  setBusy(null);
                }}
              >
                Reopen Misconception
              </Button>
            </div>
            <span className="tnum text-sm text-muted-foreground">mastered {m.masteredDate || ""}</span>
          </ItemCard>
        ))}
      </div>

      <h4 className="eyebrow mt-4 text-muted-foreground">Timeline</h4>
      <ol className="mt-2 flex max-h-[340px] flex-col overflow-auto">
        {drill.observations.map((o) => (
          <TimelineItem key={o.id} tone="amber">
            <span className="font-semibold text-amber">
              {o.date || o.createdAt.slice(0, 10)} · teacher reopened {o.misconceptionId}
              {o.note ? ` — “${o.note}”` : ""} · memory: {o.memoryStatus}
            </span>
          </TimelineItem>
        ))}
        {drill.timeline.map((a) => (
          <TimelineItem key={a.id} tone={a.correct ? "emerald" : "terra"}>
            <span>
              {a.date} · {a.questionId} · {a.correct ? "✓" : "✗"} “{a.answer}”{a.misconceptionId ? ` · ${a.misconceptionId}` : ""}
            </span>
            {a.reasoning && <span className="text-muted-foreground italic">“{a.reasoning}”</span>}
          </TimelineItem>
        ))}
        {drill.timeline.length === 0 && <Empty>No attempts yet.</Empty>}
      </ol>
    </div>
  );
}

function TimelineItem({ tone, children }: { tone: "emerald" | "terra" | "amber"; children: ReactNode }) {
  const ring = { emerald: "border-emerald", terra: "border-terra", amber: "border-amber rounded-[2px]" }[tone];
  return (
    <li className="tnum relative flex flex-col pt-1.5 pb-2 pl-5 text-[0.8rem] [overflow-wrap:anywhere] before:absolute before:top-0 before:bottom-0 before:left-[4px] before:w-px before:bg-line-2">
      <span aria-hidden="true" className={cn("absolute top-[11px] left-0 z-10 size-[9px] rounded-full border-2 bg-white", ring)} />
      {children}
    </li>
  );
}

function PlanCard({ overview }: { overview: TeacherOverview | null }) {
  const { t } = useApp();
  const grounding = {
    geniffy_batch_context: "Grounded in the top batch misconceptions + Geniffy batch context (batch_madhyamik_2026).",
    local_syllabus_file: "Grounded in the top batch misconceptions + the local syllabus file (not yet in Geniffy).",
    none: "Grounded in the top batch misconceptions (no syllabus uploaded).",
  };
  return (
    <section className="rounded-[14px] border bg-card p-4 sm:p-5">
      <h3 className="text-base font-bold">{t("tomorrowPlanTitle")}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{overview ? grounding[overview.syllabus.groundedIn] : "Grounded in the top batch misconceptions + shared syllabus."}</p>
      <ol className="mt-3 flex flex-col gap-3">
        {(overview?.tomorrowPlan ?? []).map((step, i) => (
          <li key={step} className="relative pl-8 text-[0.85rem] leading-relaxed [overflow-wrap:anywhere]">
            <span className="tnum absolute top-0 left-0 grid size-[22px] place-items-center rounded-full border-[1.5px] border-foreground text-[0.7rem] font-bold">{i + 1}</span>
            {step.replace(/^[\d১২৩৪]+\.\s*/, "")}
          </li>
        ))}
      </ol>
    </section>
  );
}

function SyllabusCard({ overview, onUploaded }: { overview: TeacherOverview | null; onUploaded: () => Promise<void> }) {
  const [status, setStatus] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const report = (res: SyllabusUpload) => {
    if (!res.geniffyConfigured) {
      setStatus(`${res.filename}: Geniffy key not configured — nothing uploaded (plan uses the local file).`);
      toast("Syllabus not uploaded", { description: "No Geniffy key — the plan uses the local file" });
    } else if (res.reused) {
      setStatus(`Reused existing source ${res.source?.id} in ${res.batchSpace} (same file already uploaded).`);
      toast.success("Syllabus already in the batch space", { description: "Same file — existing source reused, not duplicated" });
    } else {
      setStatus(`Uploaded ${res.filename} to ${res.batchSpace} as new source ${res.source?.id}.`);
      toast.success("Syllabus uploaded", { description: `${res.filename} → ${res.batchSpace}` });
    }
  };

  const loadDefault = async () => {
    setBusy(true);
    setStatus("Uploading syllabus via Geniffy memories.addFile()…");
    try {
      report(await asUser(TEACHER, () => postJson<SyllabusUpload>("/api/teacher/syllabus/default")));
      await onUploaded();
    } catch (err) {
      setStatus(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const upload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setStatus(`Uploading ${file.name}…`);
    try {
      const fd = new FormData();
      fd.append("file", file);
      report(await asUser(TEACHER, () => api<SyllabusUpload>("/api/teacher/syllabus/upload", { method: "POST", body: fd })));
      await onUploaded();
    } catch (err) {
      setStatus(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[14px] border bg-card p-4 sm:p-5">
      <h3 className="text-base font-bold">Shared Batch Syllabus</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Space <code className="rounded bg-paper-2 px-1 font-mono text-xs">{overview?.batchSpace ?? "batch_madhyamik_2026"}</code> · uploaded once with{" "}
        <code className="rounded bg-paper-2 px-1 font-mono text-xs">memories.addFile()</code>; re-uploading the same file is reused, not duplicated.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <Button size="sm" onClick={loadDefault} disabled={busy}>
          Load Madhyamik Math Syllabus (.md)
        </Button>
        <form onSubmit={upload} className="flex flex-wrap items-center gap-2 rounded-[10px] border border-dashed border-line-2 p-2">
          <input
            type="file"
            accept=".md,.txt,.pdf,.docx,.csv,.html"
            aria-label="Syllabus or notes file"
            className="min-w-0 flex-[1_1_160px] text-xs file:mr-2 file:cursor-pointer file:rounded-md file:border file:border-line-2 file:bg-white file:px-2 file:py-1 file:text-xs file:font-semibold"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Button type="submit" variant="outline" size="sm" className="bg-white" disabled={busy || !file}>
            <UploadCloud aria-hidden="true" />
            Upload File
          </Button>
        </form>
      </div>
      {status && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          {status}
        </p>
      )}
      {(overview?.batchContext.sources ?? []).length > 0 && (
        <div className="mt-2 flex flex-col gap-1.5">
          {overview!.batchContext.sources.map((s) => (
            <ItemCard key={s.id} accent="line" className="text-sm">
              {s.title || s.id} · {s.status}
            </ItemCard>
          ))}
        </div>
      )}
      <Collapsible open={open} onOpenChange={setOpen} className="mt-3">
        <CollapsibleTrigger className="flex cursor-pointer items-center gap-1 text-sm font-semibold text-ink-2">
          Recalled syllabus context (<code className="font-mono text-xs">batchContext.contextText</code>)
          <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <pre className="code-block mt-2">{(overview?.batchContext.contextText ?? "").slice(0, 2000) || "(empty)"}</pre>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}

function WorksheetCard({ worksheet: ws, wsLang, setWsLang }: { worksheet: Worksheet | null; wsLang: Lang; setWsLang: (l: Lang) => void }) {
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
    a.download = `remedial-worksheet-${ws.language}-${ws.date}.md`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const bn = ws?.language === "bn";
  const L = bn
    ? { why: "কেন ভুল হয়", quote: "একজন শিক্ষার্থীর যুক্তি", ex: "উদাহরণ: ভুল বনাম সঠিক", trap: "ভুল", correct: "সঠিক", practice: "অনুশীলনী", key: "উত্তরমালা (শিক্ষকের জন্য)", for: "যাদের জন্য", syl: "সিলেবাস" }
    : { why: "Why students fail", quote: "A student's reasoning", ex: "Worked example: trap vs correct", trap: "Trap", correct: "Correct", practice: "Practice", key: "Answer key (teacher only)", for: "For", syl: "Syllabus" };

  return (
    <section id="worksheetCard" className="mt-6 rounded-[14px] border bg-card p-5 sm:p-6">
      <div className="worksheet-actions flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-[1_1_280px]">
          <div className="eyebrow mb-1 text-muted-foreground">Printable · bilingual</div>
          <h2 className="text-lg font-bold tracking-[-0.015em]">Remedial Worksheet Preview</h2>
          <p className="mt-1 text-sm text-muted-foreground">Top active batch misconceptions · worked trap-vs-correct example · 2 practice items each · answer key last.</p>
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
          <Button variant="outline" size="sm" className="bg-white" onClick={print} disabled={!ws}>
            <Printer aria-hidden="true" />
            Print Worksheet
          </Button>
          <Button variant="outline" size="sm" className="bg-white" onClick={download} disabled={!ws}>
            <Download aria-hidden="true" />
            Download (.md)
          </Button>
        </div>
      </div>
      <div className="worksheet-stage mt-4 rounded-[10px] bg-paper-2 p-2 sm:p-6">
        <article lang={bn ? "bn" : "en"} className="worksheet mx-auto max-w-[800px] rounded bg-white px-5 py-6 shadow-[var(--shadow-card)] [overflow-wrap:anywhere] sm:px-12 sm:py-10">
          {!ws ? (
            <p className="text-muted-foreground">Loading worksheet…</p>
          ) : (
            <>
              <h1>{ws.title}</h1>
              <p className="tnum text-sm text-muted-foreground">
                {ws.batchId} · {ws.date}
              </p>
              <p className="mt-3 text-ink-2 italic">{ws.instructions}</p>
              {ws.sections.length === 0 && <p className="text-muted-foreground">No active misconceptions — nothing to remediate.</p>}
              {ws.sections.map((s, i) => (
                <section key={s.misconceptionId} className="ws-section">
                  <h2 className="mt-7 mb-1 border-b-[1.5px] border-foreground pb-1.5 text-[1.08rem] font-bold">
                    {i + 1}. {s.title}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {s.topic} · {L.for}: {s.studentsAffected.join(", ")}
                  </p>
                  <p className="my-1.5">
                    {L.why}: {s.whyStudentsFail}
                  </p>
                  {s.studentQuote && (
                    <blockquote className="my-1.5 rounded-lg bg-paper px-3.5 py-2.5 text-ink-2">
                      {L.quote}: “{s.studentQuote}”
                    </blockquote>
                  )}
                  {s.syllabusLine && (
                    <p className="my-1.5 border-t pt-2 text-sm text-muted-foreground">
                      {L.syl}: {s.syllabusLine}
                    </p>
                  )}
                  <div className="ws-example mt-2 rounded-lg border px-3.5 py-2.5">
                    <h3 className="eyebrow mb-1.5 text-muted-foreground">{L.ex}</h3>
                    <p className="ws-q tnum font-bold">{s.workedExample.question}</p>
                    <p className="ws-trap my-1 text-terra">
                      ✗ {L.trap}: {s.workedExample.trapAnswer} — “{s.workedExample.trapReasoning}”
                    </p>
                    <p className="ws-correct font-semibold text-emerald">
                      ✓ {L.correct}: {s.workedExample.correctAnswer} — {s.workedExample.correctMethod}
                    </p>
                  </div>
                  <h3 className="eyebrow mt-4 mb-1.5 text-muted-foreground">{L.practice}</h3>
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
                <h2 className="mt-6 mb-2 border-b-[1.5px] border-emerald pb-1.5 text-[1.08rem] font-bold text-emerald">{L.key}</h2>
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
