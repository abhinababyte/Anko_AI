import { Info, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AskChatbotWidget } from "@/components/ask-chatbot";
import { Segmented } from "@/components/segmented";
import { stopVoiceInput } from "@/components/voice-mic-button";
import { SyllabusPdfButtons } from "@/components/syllabus-pdf-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, openTutorSession, postJson } from "@/lib/api";
import { chapterTitle, examName, subjectName, subjectsOf } from "@/lib/curriculum";
import { addDays, dayDelta, errorMessage, localDigits } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import type { I18nKey } from "@/lib/i18n";
import type { AttemptResult, Confidence, ExamId, ForgetResponse, Lang, PromptPreview, SubjectId, TutorSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DEMO_START_DATE, initialSessionDate, useApp } from "@/state/app-state";

import { CompareMemoryDialog } from "./compare-memory-dialog";
import type { StepStates } from "./demo-tour";
import { DoubtsDrawer } from "./doubts-drawer";
import { MemoryVaultSheet } from "./memory-vault-sheet";
import { MiniMockPanel } from "./mini-mock-panel";
import { PromptInspector } from "./prompt-inspector";
import { ActiveMemoryDrawer } from "./right-rail";
import { TutorCard, type Feedback } from "./tutor-card";

const dateFieldClass =
  "h-8 w-full min-w-0 rounded-[8px] border border-line-2 bg-white px-2.5 text-xs font-medium text-foreground transition-[border-color,box-shadow] duration-150 hover:border-ink-2/50 focus:border-ring focus:ring-[3px] focus:ring-ring/20 focus:outline-none sm:w-[145px]";

export function StudentWorkspace({ studentId }: { studentId: string }) {
  const app = useApp();
  const {
    t,
    lang,
    user,
    topic,
    setTopic,
    subjectId,
    setSubjectId,
    chapterId,
    setChapterId,
    sessionDate,
    setSessionDate,
    memoryEnabled,
    chipLang,
    sessionNonce,
    refreshSession,
    bootstrap,
    memoryVaultOpen,
    setMemoryVaultOpen,
    setDemoTourOpen,
  } = app;

  const [session, setSession] = useState<TutorSession | null>(null);
  const [preview, setPreview] = useState<PromptPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [forgetting, setForgetting] = useState(false);
  const [ledgerKey, setLedgerKey] = useState(0);
  const [compareOpen, setCompareOpen] = useState(false);
  const [mode, setMode] = useState<"practice" | "mock">("practice");
  /** where this student's calendar starts; the workspace remounts per student, and Reset returns to this date */
  const [startDate] = useState(() => initialSessionDate(studentId));
  const travelled = dayDelta(startDate, sessionDate);
  const days = (n: number, sign = "") => fill(t(Math.abs(n) === 1 ? "dayOne" : "dayMany"), { n: sign + localDigits(Math.abs(n), lang) });
  /** 0 until the Mini-Mock is first opened; a new number starts it over */
  const [mockKey, setMockKey] = useState(0);

  const tRef = useRef(t);
  tRef.current = t;
  const pendingFill = useRef<"wrong" | null>(null);
  const requestId = useRef(0);
  const chipLangRef = useRef(chipLang);
  chipLangRef.current = chipLang;
  // subject / chapter are read through refs: changing them calls refreshSession() explicitly, and
  // pinning the server's default subject after the first load must not trigger a second fetch.
  const subjectRef = useRef(subjectId);
  subjectRef.current = subjectId;
  const chapterRef = useRef(chapterId);
  chapterRef.current = chapterId;

  const examId: ExamId | null = user?.exam ?? session?.scope?.examId ?? null;
  const activeSubject: SubjectId | null = subjectId ?? session?.scope?.subjectId ?? null;
  const subjects = subjectsOf(bootstrap, examId);

  const openSession = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await openTutorSession(
        { subjectId: subjectRef.current, chapterId: chapterRef.current, topic, sessionDate, language: lang },
        memoryEnabled
      );
      if (id !== requestId.current) return;
      if (!subjectRef.current && data.scope?.subjectId) {
        subjectRef.current = data.scope.subjectId;
        setSubjectId(data.scope.subjectId); // pin the server's default subject (first with an active trap)
      }
      setSession(data);
      setPreview(data.memoryPromptPreview);
      setLedgerKey((k) => k + 1);
      if (pendingFill.current === "wrong") {
        pendingFill.current = null;
        const activeChip = chipLangRef.current ?? lang;
        const chips = data.question.reasoningChips[activeChip] ?? data.question.reasoningChips.en;
        setAnswer(data.question.commonTrapAnswers[0] ?? "");
        setReasoning(chips[0] ?? "");
      }
    } catch (err) {
      if (id === requestId.current) {
        const msg = errorMessage(err);
        setLoadError(msg);
        toast.error(tRef.current("toastOpenFailed"), { description: msg });
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [topic, sessionDate, lang, memoryEnabled, setSubjectId]);

  useEffect(() => {
    void openSession();
  }, [openSession, studentId, sessionNonce]);

  useEffect(() => {
    setFeedback(null);
  }, [studentId, memoryEnabled]);

  // One toast per move, once the date settles: typing a year changes the value at every key.
  const announceTravel = useRef(() => {});
  announceTravel.current = () => {
    if (!travelled) return;
    toast(fill(t(travelled > 0 ? "travelLater" : "travelEarlier"), { days: days(travelled, travelled > 0 ? "+" : "") }), {
      id: "time-travel",
      description: t(!memoryEnabled ? "travelOff" : app.geniffy?.configured ? "travelGeniffy" : "travelLocal"),
    });
  };
  useEffect(() => {
    const timer = setTimeout(() => announceTravel.current(), 350);
    return () => clearTimeout(timer);
  }, [sessionDate]);

  // both sheets stay mounted, so a mic left on would keep typing into the hidden one
  useEffect(() => stopVoiceInput(), [mode]);

  // Back / Forward can switch the subject too: work typed for the old one goes, as with the sidebar
  const shownSubject = useRef(subjectId);
  useEffect(() => {
    const before = shownSubject.current;
    shownSubject.current = subjectId;
    if (!before || before === subjectId) return;
    setFeedback(null);
    setAnswer("");
    setReasoning("");
  }, [subjectId]);

  // a self-rating belongs to one question only
  useEffect(() => {
    setConfidence(null);
  }, [studentId, session?.question.id]);

  const steps = useMemo<StepStates>(() => {
    const s = session?.student;
    const misconceptions = s?.misconceptions ?? [];
    const attempts = s?.recentAttempts ?? [];
    const hasWrong = attempts.some((a) => !a.correct);
    const activeFrac = misconceptions.find((m) => m.misconceptionId === "adding_denominators");
    const masteredAny = misconceptions.some((m) => m.status === "mastered");
    const firstWrongDate = attempts.find((x) => !x.correct)?.date || "";
    const returnedLater = hasWrong && attempts.some((a) => a.date > firstWrongDate);
    return {
      save: hasWrong ? "done" : "active",
      return: returnedLater || (hasWrong && sessionDate > DEMO_START_DATE) ? "done" : hasWrong ? "active" : "",
      retrieve: activeFrac && session?.targetedMisconceptionId === "adding_denominators" ? "active" : masteredAny ? "done" : "",
      master: masteredAny ? "done" : activeFrac && activeFrac.streak > 0 ? "active" : "",
    };
  }, [session, sessionDate]);

  const chooseMode = (next: "practice" | "mock") => {
    setMode(next);
    if (next === "mock") setMockKey((k) => k || 1);
  };

  /** From the empty memory rail: back to the sheet, with the cursor in the answer box. */
  const startSolving = () => {
    setMode("practice");
    requestAnimationFrame(() => {
      const field = document.getElementById("tutor-answer");
      field?.scrollIntoView({ block: "center" });
      field?.focus({ preventScroll: true });
    });
  };

  // the demo steps drive the single-question sheet, so each of them returns to it
  const fillWrong = useCallback(() => {
    setMode("practice");
    setFeedback(null);
    if (studentId === "arjun") {
      // the scripted demo always runs on Mathematics · Fractions, whatever subject is open
      pendingFill.current = "wrong";
      setSubjectId("mathematics");
      setChapterId("auto");
      setTopic("Fractions");
      setSessionDate(DEMO_START_DATE);
      refreshSession();
      return;
    }
    const q = session?.question;
    if (!q) return;
    const chips = q.reasoningChips[chipLang ?? lang] ?? q.reasoningChips.en;
    setAnswer(q.commonTrapAnswers[0] ?? "");
    setReasoning(chips[0] ?? "");
  }, [studentId, session?.question, chipLang, lang, setTopic, setSessionDate, refreshSession, setSubjectId, setChapterId]);

  const advance = useCallback(() => {
    setMode("practice");
    setFeedback(null);
    setTopic("auto");
    setChapterId("auto");
    setSessionDate(addDays(sessionDate, 3));
  }, [setTopic, setChapterId, setSessionDate, sessionDate]);

  // Step 3 re-runs the briefing for the auto-targeted question; it only moves the date if
  // step 2 (Return) hasn't happened yet, so "3 days ago" stays true.
  const recall = useCallback(() => {
    setMode("practice");
    setFeedback(null);
    setTopic("auto");
    setChapterId("auto");
    if (sessionDate <= DEMO_START_DATE) setSessionDate(addDays(sessionDate, 3));
    else refreshSession();
  }, [setTopic, setChapterId, setSessionDate, sessionDate, refreshSession]);

  /** Subject Sidebar / Switcher: new subject, chapter back to Auto, stale work cleared. */
  const chooseSubject = useCallback(
    (next: SubjectId) => {
      setFeedback(null);
      setAnswer("");
      setReasoning("");
      setTopic("auto");
      setChapterId("auto");
      setSubjectId(next);
      refreshSession();
    },
    [setTopic, setChapterId, setSubjectId, refreshSession]
  );

  const chooseChapter = useCallback(
    (next: string) => {
      setFeedback(null);
      setTopic("auto");
      setChapterId(next);
      refreshSession();
    },
    [setTopic, setChapterId, refreshSession]
  );

  const fillRight = useCallback(() => {
    setMode("practice");
    const q = session?.question;
    if (!q) return;
    const chips = q.reasoningChips[chipLang ?? lang] ?? q.reasoningChips.en;
    setAnswer(q.canonicalAnswer);
    setReasoning(chips[1] ?? "");
  }, [session?.question, chipLang, lang]);

  const resetCohort = useCallback(async () => {
    setBusy(true);
    try {
      await postJson("/api/demo/reset");
      toast.success(tRef.current("toastReset"), { description: tRef.current("toastResetSub") });
      setMockKey((k) => k && k + 1);
      setFeedback(null);
      setAnswer("");
      setReasoning("");
      setTopic("auto");
      setChapterId("auto");
      setSessionDate(initialSessionDate(studentId));
      await app.reloadBootstrap();
      refreshSession();
    } catch (err) {
      toast.error(tRef.current("toastResetFailed"), { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }, [setTopic, setChapterId, setSessionDate, app, refreshSession, studentId]);

  const { setStudentStepper } = app;
  const trapHint = session?.question.commonTrapAnswers[0];
  useEffect(() => {
    setStudentStepper({
      steps,
      isArjun: studentId === "arjun",
      trapHint,
      busy: busy || loading || submitting,
      onFillWrong: fillWrong,
      onAdvance: advance,
      onRecall: recall,
      onFillRight: fillRight,
      onReset: () => void resetCohort(),
    });
    return () => setStudentStepper(null);
  }, [setStudentStepper, steps, studentId, trapHint, busy, loading, submitting, fillWrong, advance, recall, fillRight, resetCohort]);

  const handleForgetMe = async () => {
    setForgetting(true);
    try {
      const res = await api<ForgetResponse>("/api/memory/me", { method: "DELETE" });
      toast.success(t("toastErased"), {
        description: t(res.geniffyForgotten ? "toastErasedBoth" : "toastErasedLocal"),
      });
      setMockKey((k) => k && k + 1);
      setFeedback(null);
      setAnswer("");
      setReasoning("");
      setTopic("auto");
      await app.reloadBootstrap();
      refreshSession();
    } catch (err) {
      toast.error(t("toastEraseFailed"), { description: errorMessage(err) });
    } finally {
      setForgetting(false);
    }
  };

  const submit = async () => {
    const q = session?.question;
    if (!q) return;
    const submittedAnswer = answer.trim();
    const submittedReasoning = reasoning.trim();
    const submittedSubject = subjectRef.current;
    /** Back was pressed meanwhile: the answer is saved, but its feedback belongs to a sheet no longer open */
    const movedOn = () => subjectRef.current !== submittedSubject;
    setSubmitting(true);
    try {
      const res = await postJson<AttemptResult>("/api/tutor/attempt", {
        questionId: q.id,
        studentAnswer: submittedAnswer,
        reasoning: submittedReasoning,
        sessionDate,
        language: lang,
        memoryEnabled,
        ...(confidence ? { confidence } : {}),
      });
      const notes: string[] = [];
      if (res.diagnosis && res.diagnosis.source !== "correct") {
        const how = { trap_answer: "howTrap", reasoning_keyword: "howKeyword", question_target: "howTopic" } as const;
        notes.push(fill(t(how[res.diagnosis.source]), { word: res.diagnosis.matchedKeyword ?? "" }));
      }
      notes.push(res.saved ? t("saveOn") : t("saveOff"));
      if (!movedOn()) setFeedback({
        ok: res.attempt.correct,
        submittedAnswer,
        text: res.feedback,
        notes,
        confidenceFlag: res.confidenceFlag,
        confidenceNote: res.confidenceNote,
        diagnosis: res.diagnosis,
        masteryAction: res.masteryAction,
        misconceptionState: res.misconceptionState,
        misconceptionTitle: res.misconceptionDef
          ? lang === "bn"
            ? res.misconceptionDef.titleBn
            : res.misconceptionDef.titleEn
          : undefined,
        remedy: res.misconceptionDef
          ? lang === "bn"
            ? res.misconceptionDef.remedyBn
            : res.misconceptionDef.remedyEn
          : undefined,
      });
      setPreview(res.memoryPromptPreview);
      setAnswer("");
      setReasoning("");
      setConfidence(null);
      announceAttempt(res, lang, t);
      setLedgerKey((k) => k + 1);
      await Promise.all([openSession(), app.reloadBootstrap()]);
    } catch (err) {
      if (!movedOn()) setFeedback({ ok: false, failed: true, submittedAnswer, text: errorMessage(err), notes: [] });
    } finally {
      setSubmitting(false);
    }
  };

  const chapters = session?.scope?.chapters ?? [];
  const trapCounts = session?.student.subjectTrapCounts ?? null;
  const subjectSwitcher = (
    <SubjectSwitcher
      subjects={subjects}
      active={activeSubject}
      counts={trapCounts}
      onChoose={chooseSubject}
      disabled={loading || submitting}
    />
  );

  return (
    <main id="main-content" className="pb-24 lg:pb-8">

      {/* Subject Sidebar (lg+) · Focal Practice Sheet · Live Mistake Memory Rail */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[176px_minmax(0,2.33fr)_minmax(280px,1fr)] xl:grid-cols-[200px_minmax(0,2.33fr)_minmax(300px,1fr)] xl:gap-7 2xl:grid-cols-[220px_minmax(0,2.4fr)_minmax(380px,1fr)] 2xl:gap-10">
        {/* Subject Sidebar: strictly the subjects of the signed-in exam */}
        <nav aria-label={t("subjectsTitle")} className="sticky top-20 hidden min-w-0 lg:block">
          <div className="rounded-[14px] border border-border bg-white p-3 shadow-[var(--shadow-card)]">
            <div className="flex items-baseline justify-between gap-2 px-1 pb-2">
              <span className="marginalia">{t("subjectsTitle")}</span>
              <span className="truncate text-[0.68rem] font-bold text-primary">{examName(bootstrap, examId, lang)}</span>
            </div>
            {subjectSwitcher}
          </div>
        </nav>

        {/* Focal Practice Sheet */}
        <div className="min-w-0">
          {/* Mobile / tablet: horizontal subject switcher right above the controls */}
          <div className="-mx-1 mb-2 overflow-x-auto px-1 pb-1 lg:hidden">{subjectSwitcher}</div>

          {/* Subject header: active subject + official syllabus PDF */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-white/80 px-3 py-2 2xl:flex-nowrap">
            <div className="flex min-w-0 items-baseline gap-2">
              <h1 className="font-editorial truncate text-base font-semibold tracking-[-0.01em] text-foreground">
                {subjectName(bootstrap, activeSubject, lang) || "…"}
              </h1>
              {/* the sidebar names the exam from lg up, so between lg and 1680px its room goes to the subject */}
              <span className="truncate text-xs font-semibold text-muted-foreground lg:hidden min-[1680px]:inline">{examName(bootstrap, examId, lang)}</span>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2 2xl:shrink-0 2xl:flex-nowrap">
              <Segmented
                size="sm"
                label={t("modeLabel")}
                value={mode}
                onChange={chooseMode}
                options={[
                  { value: "practice", label: t("modePractice") },
                  { value: "mock", label: t("modeMock") },
                ]}
              />
              <SyllabusPdfButtons examId={examId} subjectId={activeSubject} compact />
              {examId && activeSubject && <DoubtsDrawer examId={examId} subjectId={activeSubject} />}
            </div>
          </div>

          {/* kept mounted once opened, so switching tabs doesn't lose the answers */}
          {mockKey > 0 && (
            <div className={cn(mode !== "mock" && "hidden")}>
              <MiniMockPanel
                key={`${studentId}-${mockKey}`}
                subjectId={activeSubject}
                sessionDate={sessionDate}
                active={mode === "mock"}
                onSaved={() => {
                  setLedgerKey((k) => k + 1);
                  void openSession();
                  void app.reloadBootstrap();
                }}
              />
            </div>
          )}

          <div className={cn(mode !== "practice" && "hidden")}>

            {/* Compact Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <div className="flex min-w-[220px] flex-1 items-center gap-1.5">
                  <span className="shrink-0 text-xs font-semibold text-ink-2">{t("chapterLabel")}</span>
                  <Select value={chapterId} onValueChange={chooseChapter}>
                    <SelectTrigger
                      className="h-8 w-full min-w-[180px] max-w-[340px] rounded-[7px] border-border bg-white text-xs data-[size=default]:h-8"
                      aria-label={t("chapterLabel")}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">{t("chapterAuto")}</SelectItem>
                      {chapters.map((c) => (
                        <SelectItem key={c.id} value={c.id} lang={lang === "bn" ? "bn" : undefined}>
                          {chapterTitle(c, lang)}
                          {c.questionCount ? ` · ${c.questionCount}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
                  <span className="shrink-0">{t("dateLabel")}</span>
                  <input
                    type="date"
                    className={cn(dateFieldClass, "tnum")}
                    value={sessionDate}
                    onChange={(e) => e.target.value && setSessionDate(e.target.value)}
                  />
                  {travelled !== 0 && (
                    <span
                      data-testid="travel-chip"
                      title={fill(t("travelTitle"), { days: days(travelled) })}
                      className="tnum shrink-0 rounded-[6px] border border-amber-line bg-amber-tint px-2 py-0.5 text-[0.72rem] font-bold whitespace-nowrap text-terra"
                    >
                      {days(travelled, travelled > 0 ? "+" : "−")}
                    </span>
                  )}
                </label>
              </div>

              <Button type="button" variant="outline" size="xs" className="h-8 bg-white px-2.5 text-xs" onClick={() => refreshSession()} disabled={loading}>
                <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
                {t("refreshBriefingBtn")}
              </Button>
            </div>

            {session?.chapterFallback && (
              <p role="status" className="mt-1.5 flex items-start gap-2 rounded-[10px] border border-dashed border-line-2 bg-paper px-3 py-1.5 text-xs font-medium text-ink-2">
                <Info className="mt-px size-3.5 shrink-0 text-primary" aria-hidden="true" />
                {t("chapterFallbackNote")}
              </p>
            )}

            <TutorCard
              session={session}
              loading={loading}
              loadError={loadError}
              onRetryOpen={() => void openSession()}
              answer={answer}
              setAnswer={setAnswer}
              reasoning={reasoning}
              setReasoning={setReasoning}
              confidence={confidence}
              setConfidence={setConfidence}
              onSubmit={submit}
              submitting={submitting}
              feedback={feedback}
              onCompare={() => setCompareOpen(true)}
            />

            <PromptInspector preview={preview} />
          </div>
        </div>

        {/* Right Rail (35%): Light Swiss Memory Margin Rail */}
        <ActiveMemoryDrawer
          studentId={studentId}
          studentName={session?.student.name ?? user?.displayName ?? studentId}
          student={session?.student ?? null}
          loading={!loadError}
          refreshKey={ledgerKey}
          onOpenVault={() => setMemoryVaultOpen(true)}
          onOpenTour={() => setDemoTourOpen(true)}
          onStart={startSolving}
          onForget={handleForgetMe}
          forgetting={forgetting}
        />
      </div>

      <AskChatbotWidget mode="student" examId={examId} subjectId={activeSubject} chapterId={chapterId} />

      <CompareMemoryDialog
        open={compareOpen}
        onOpenChange={setCompareOpen}
        scope={{ subjectId: activeSubject, chapterId, topic, sessionDate, language: lang }}
      />

      <MemoryVaultSheet
        open={memoryVaultOpen}
        onOpenChange={setMemoryVaultOpen}
        studentId={studentId}
        onForget={handleForgetMe}
        forgetting={forgetting}
      />
    </main>
  );
}

/** Subject list for the sidebar (vertical, lg+) and the mobile switcher (horizontal). */
function SubjectSwitcher({
  subjects,
  active,
  counts,
  onChoose,
  disabled,
}: {
  subjects: SubjectId[];
  active: SubjectId | null;
  /** null until the first session arrives: no badge, rather than a wrong "clear" */
  counts: Partial<Record<SubjectId, { active: number; mastered: number }>> | null;
  onChoose: (s: SubjectId) => void;
  disabled: boolean;
}) {
  const { t, lang, bootstrap } = useApp();
  return (
    <ul className="flex gap-1.5 lg:flex-col lg:gap-1" data-testid="subject-switcher">
      {subjects.map((sid) => {
        const on = sid === active;
        const n = counts?.[sid]?.active ?? 0;
        return (
          <li key={sid} className="shrink-0 lg:shrink">
            <button
              type="button"
              aria-current={on ? "page" : undefined}
              data-subject={sid}
              disabled={disabled && !on}
              onClick={() => !on && onChoose(sid)}
              className={cn(
                "flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5 text-left text-xs font-semibold whitespace-nowrap transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60 lg:whitespace-normal",
                on ? "border-primary bg-cobalt-tint text-primary" : "border-border bg-background text-ink-2 hover:border-line-2 hover:bg-white"
              )}
            >
              <span className="min-w-0 leading-tight lg:[overflow-wrap:anywhere]" lang={lang === "bn" ? "bn" : undefined}>
                {subjectName(bootstrap, sid, lang)}
              </span>
              <span
                className={cn(
                  "tnum shrink-0 rounded-[5px] px-1.5 py-px font-mono text-[0.64rem] font-bold",
                  !counts ? "w-12 animate-pulse bg-paper-2" : n > 0 ? "bg-amber-tint text-terra" : "bg-emerald-tint text-emerald"
                )}
              >
                {!counts ? "\u00a0" : n > 0 ? `${n} ${t("subjectActive")}` : `${t("subjectClear")} ✓`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function announceAttempt(res: AttemptResult, lang: Lang, t: (key: I18nKey) => string) {
  if (!res.saved) {
    toast(t("toastNotSaved"), { description: t("toastNotSavedSub") });
    return;
  }
  const title = res.misconceptionDef ? (lang === "bn" ? res.misconceptionDef.titleBn : res.misconceptionDef.titleEn) : "";
  // one line, so the toast stays off the rail's counters while they change; the feedback card has the full title
  const classNames = { description: "sm:line-clamp-1" };
  const m = res.misconceptionState;
  switch (res.masteryAction) {
    case "retired_mastered":
      toast.success(t("toastMastered"), { description: fill(t("toastMasteredSub"), { title }), duration: 5000, classNames });
      break;
    case "flagged":
      toast(t("toastFlagged"), { description: fill(t("toastFlaggedSub"), { title }), classNames });
      break;
    case "progress":
      toast.success(fill(t("toastStreak"), { n: `${m?.streak}/${m?.required}` }), { description: fill(t("toastStreakSub"), { title }), classNames });
      break;
    default:
      toast.success(t("toastCorrect"));
  }
}
