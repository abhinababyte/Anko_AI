import { Lock } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Drawer } from "vaul";
import { AskChatbotWidget } from "@/components/ask-chatbot";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, postJson } from "@/lib/api";
import { chapterTitle, examName, subjectName } from "@/lib/curriculum";
import { errorMessage, useMediaQuery } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import type { Drilldown, Lang, ReopenResponse, SyncResponse, TeacherOverview, Worksheet } from "@/lib/types";
import { useApp } from "@/state/app-state";
import { ClassPrep } from "./class-prep";
import { DoubtsPanel } from "./doubts-panel";
import { KpiStrip } from "./kpi-strip";
import { MisconceptionRadar } from "./misconception-radar";
import { SyllabusCard } from "./plan-and-syllabus";
import { DrillPanel, DrillPlaceholder } from "./student-drilldown";


const EASE = [0.22, 1, 0.36, 1] as const;

export function TeacherWorkspace() {
  const {
    t,
    lang,
    user,
    bootstrap,
    setGeniffy,
    teacherFilter,
    setTeacherFilter,
    teacherDrillId,
    setTeacherDrillId,
    teacherChapterId,
    setTeacherChapterId,
  } = useApp();
  // the scope itself comes from the signed cookie; only the chapter filter is chosen here
  const chapterQuery = teacherChapterId !== "all" ? `&chapterId=${encodeURIComponent(teacherChapterId)}` : "";
  const [overview, setOverview] = useState<TeacherOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  // follows the app's language until the teacher picks one for the handout; from then on it is theirs
  const [pickedWsLang, setWsLang] = useState<Lang | null>(null);
  const wsLang = pickedWsLang ?? lang;
  const [worksheet, setWorksheet] = useState<Worksheet | null>(null);
  const [wsLoading, setWsLoading] = useState(true);
  const [wsError, setWsError] = useState<string | null>(null);

  const [drill, setDrill] = useState<Drilldown | null>(null);
  const [drillLoading, setDrillLoading] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);

  const [syncStatus, setSyncStatus] = useState("");
  const [syncing, setSyncing] = useState(false);
  // "print" keeps the desktop layout on paper: a narrow page must not swap in the student drawer
  const wide = useMediaQuery("(min-width: 1024px), print");

  // read through a ref: a new language must not refetch data that comes in both
  const tRef = useRef(t);
  tRef.current = t;
  const overviewReq = useRef(0);
  const wsReq = useRef(0);
  const drillReq = useRef(0);

  const applyOverview = useCallback(
    (o: TeacherOverview) => {
      setOverview(o);
      setGeniffy(o.geniffyStatus);
    },
    [setGeniffy]
  );

  const loadOverview = useCallback(async () => {
    const id = ++overviewReq.current;
    setOverviewLoading(true);
    try {
      const data = await api<TeacherOverview>(`/api/teacher/batch?lang=${lang}${chapterQuery}`);
      if (id !== overviewReq.current) return;
      applyOverview(data);
      setOverviewError(null);
    } catch (err) {
      if (id === overviewReq.current) setOverviewError(errorMessage(err));
    } finally {
      if (id === overviewReq.current) setOverviewLoading(false);
    }
  }, [lang, applyOverview, chapterQuery]);

  const loadWorksheet = useCallback(async (l: Lang) => {
    const id = ++wsReq.current;
    setWsLoading(true);
    try {
      const data = await api<Worksheet>(`/api/teacher/worksheet?lang=${l}${chapterQuery}`);
      if (id !== wsReq.current) return;
      setWorksheet(data);
      setWsError(null);
    } catch (err) {
      if (id === wsReq.current) {
        const msg = errorMessage(err);
        setWsError(msg);
        toast.error(tRef.current("wsFailed"), { description: msg });
      }
    } finally {
      if (id === wsReq.current) setWsLoading(false);
    }
  }, [chapterQuery]);

  const loadDrill = useCallback(async (studentId: string) => {
    const id = ++drillReq.current;
    setDrillLoading(true);
    setDrillError(null);
    try {
      const data = await api<Drilldown>(`/api/teacher/student/${encodeURIComponent(studentId)}`);
      if (id !== drillReq.current) return;
      setDrill(data);
    } catch (err) {
      if (id === drillReq.current) {
        const msg = errorMessage(err);
        setDrillError(msg);
        toast.error(tRef.current("twDrillFailed"), { description: msg });
      }
    } finally {
      if (id === drillReq.current) setDrillLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadWorksheet(wsLang);
  }, [wsLang, loadWorksheet]);

  useEffect(() => {
    if (teacherDrillId) {
      setDrill((prev) => (prev?.profile.id === teacherDrillId ? prev : null));
      void loadDrill(teacherDrillId);
    } else {
      setDrill(null);
      setDrillError(null);
    }
  }, [teacherDrillId, loadDrill]);

  const sync = async () => {
    setSyncing(true);
    setSyncStatus(t("twSyncing"));
    try {
      const res = await postJson<SyncResponse>("/api/teacher/sync", { lang });
      if (res.sync.skipped) {
        setSyncStatus(t("twSkippedBody")); // the only reason the server skips a sync
        toast(t("twSkipped"));
      } else {
        const count = (k: string) => res.sync.results.filter((r) => r.status === k).length;
        setSyncStatus(fill(t("twSynced"), { refreshed: count("refreshed"), kept: count("kept_local"), errors: count("error") }));
        toast.success(t("twSyncedToast"), { description: fill(t("twRefreshed"), { n: count("refreshed") }) });
      }
      applyOverview(res.overview);
      if (teacherDrillId) await loadDrill(teacherDrillId);
    } catch (err) {
      setSyncStatus(errorMessage(err));
      toast.error(t("twSyncFailed"), { description: errorMessage(err) });
    } finally {
      setSyncing(false);
    }
  };

  const reopen = async (misconceptionId: string, note: string) => {
    if (!drill) return;
    try {
      const res = await postJson<ReopenResponse>("/api/teacher/reopen", {
        studentId: drill.profile.id,
        misconceptionId,
        note,
      });
      setDrill(res.student);
      setSyncStatus(fill(t("twReopened"), { name: res.student.profile.name }));
      toast(t("twReopenedToast"), { description: fill(t("twReopenedBody"), { name: res.student.profile.name }) });
      await Promise.all([loadOverview(), loadWorksheet(wsLang)]);
    } catch (err) {
      toast.error(t("twReopenFailed"), { description: errorMessage(err) });
    }
  };

  const showDrillPanel = Boolean(teacherDrillId);
  const drillRef = useRef<HTMLElement>(null);
  /** The button disappears with its card, so keyboard focus moves on to the panel that replaces it. */
  const inspectTop = (id: string) => {
    setTeacherDrillId(id);
    requestAnimationFrame(() => drillRef.current?.focus({ preventScroll: true }));
  };
  const placeholder = <DrillPlaceholder overview={overview} inChapter={teacherChapterId !== "all"} onInspect={inspectTop} />;
  const teacherName = (lang === "bn" && bootstrap?.teachers.find((x) => x.id === user?.userId)?.nameBn) || user?.displayName;
  const chapters = overview?.chapters ?? [];
  const scopeLabel = [examName(bootstrap, user?.exam, lang) || user?.examLabel, subjectName(bootstrap, user?.subject, lang) || user?.subjectLabel]
    .filter(Boolean)
    .join(" · ");

  const chooseChapter = (next: string) => {
    setTeacherFilter("all"); // a misconception filter from another chapter would hide everything
    setTeacherChapterId(next);
  };

  return (
    <main id="main-content" className="pb-24 lg:pb-8">
      <div>
        {/* Locked single-subject header + chapter filter (no subject switcher: Sign Out, then sign in again to change scope) */}
        <div className="print-hide mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-white px-4 py-2.5 shadow-[var(--shadow-card)]">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-teal-line bg-cobalt-tint px-2.5 py-1 text-xs font-bold text-cobalt-ink">
              <Lock className="size-3.5" aria-hidden="true" />
              {t("lockedScope")} {scopeLabel || "…"}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">{teacherName}</span>
          </div>
          <div className="flex min-w-[240px] items-center gap-1.5">
            <span className="shrink-0 text-xs font-semibold text-ink-2">{t("chapterLabel")}</span>
            <Select value={teacherChapterId} onValueChange={chooseChapter}>
              <SelectTrigger
                className="h-8 w-full min-w-[200px] max-w-[360px] rounded-[7px] border-border bg-white text-xs data-[size=default]:h-8"
                aria-label={t("chapterLabel")}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("chapterAll")}</SelectItem>
                {chapters.map((c) => (
                  <SelectItem key={c.id} value={c.id} lang={lang === "bn" ? "bn" : undefined}>
                    {chapterTitle(c, lang)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DoubtsPanel />

        <div className="print-hide">
          <KpiStrip overview={overview} loading={overviewLoading} />
          {!wide && <div className="mb-6">{placeholder}</div>}
        </div>

        {/*
          Two independent columns: the class (radar, then class prep) and the student (drill-down, then syllabus).
          Nothing is pinned: an open student panel grows in place and pushes the syllabus card down.
        */}
        <div className="prep-grid grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_460px] 2xl:gap-x-10">
          {/* a plain block on paper, so the worksheet breaks across pages normally */}
          <div className="flex min-w-0 flex-col gap-6 print:block">
          <div className="print-hide min-w-0">
          <MisconceptionRadar
            overview={overview}
            loading={overviewLoading}
            error={overviewError}
            filter={teacherFilter}
            onFilterChange={setTeacherFilter}
            drillId={teacherDrillId}
            onSelectStudent={setTeacherDrillId}
            onRefresh={() => void loadOverview()}
            onSync={() => void sync()}
            syncing={syncing}
            syncStatus={syncStatus}
          />
          </div>

          <ClassPrep
            overview={overview}
            overviewLoading={overviewLoading}
            worksheet={worksheet}
            loading={wsLoading}
            error={wsError}
            onRetry={() => void loadWorksheet(wsLang)}
            wsLang={wsLang}
            setWsLang={setWsLang}
          />
          </div>

          <div className="print-hide flex min-w-0 flex-col gap-6">
          {wide && (
            <aside className="min-w-0" aria-label={t("asideLabel")}>
              {showDrillPanel ? (
                <motion.section
                  key={`drill-${teacherDrillId}`}
                  ref={drillRef}
                  tabIndex={-1}
                  data-testid="drill-panel"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.24, ease: EASE }}
                  className="rounded-[16px] border border-line-2 bg-white p-5 shadow-[var(--shadow-card)] outline-none"
                  aria-label={t("drillLabel")}
                >
                  <DrillPanel
                    drill={drill}
                    loading={drillLoading}
                    error={drillError}
                    onRetry={() => teacherDrillId && void loadDrill(teacherDrillId)}
                    onClose={() => setTeacherDrillId(null)}
                    onReopen={reopen}
                  />
                </motion.section>
              ) : (
                placeholder
              )}
            </aside>
          )}
            <SyllabusCard overview={overview} onUploaded={loadOverview} />
          </div>
        </div>
      </div>

      {!wide && (
        <Drawer.Root open={showDrillPanel} onOpenChange={(o) => !o && setTeacherDrillId(null)}>
          <Drawer.Portal>
            <Drawer.Overlay className="print-hide fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[1px]" />
            <Drawer.Content
              className="print-hide fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-2xl border-t border-line-2 bg-paper-sheet outline-none"
              aria-describedby={undefined}
            >
              <div aria-hidden="true" className="mx-auto mt-3 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-line-2" />
              <Drawer.Title className="sr-only">{drill?.profile.name ?? t("drillLabel")}</Drawer.Title>
              <div className="overflow-auto overscroll-contain px-5 pt-2 pb-[max(20px,env(safe-area-inset-bottom))]">
                <DrillPanel
                  drill={drill}
                  loading={drillLoading}
                  error={drillError}
                  onRetry={() => teacherDrillId && void loadDrill(teacherDrillId)}
                  onClose={() => setTeacherDrillId(null)}
                  onReopen={reopen}
                />
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      )}

      <AskChatbotWidget mode="teacher" examId={user?.exam ?? null} subjectId={user?.subject ?? null} chapterId={teacherChapterId} />
    </main>
  );
}
