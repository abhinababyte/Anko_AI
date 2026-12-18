import { Info, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AskChatbotWidget } from "@/components/ask-chatbot";
import { SyllabusPdfButtons } from "@/components/syllabus-pdf-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, postJson } from "@/lib/api";
import { chapterTitle, examName, subjectName, subjectsOf } from "@/lib/curriculum";
import { addDays, errorMessage } from "@/lib/helpers";
import type { AttemptResult, ExamId, ForgetResponse, PromptPreview, SubjectId, TutorSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DEMO_START_DATE, initialSessionDate, useApp } from "@/state/app-state";

import { DemoRibbon, type StepStates } from "./demo-ribbon";
import { MemoryVaultSheet } from "./memory-vault-sheet";
import { PromptInspector } from "./prompt-inspector";
import { ActiveMemoryDrawer } from "./right-rail";
import { TutorCard, type Feedback } from "./tutor-card";

const dateFieldClass =
  "h-8 w-full min-w-0 rounded-[8px] border border-line-2 bg-white px-2.5 text-xs font-medium text-foreground transition-[border-color,box-shadow] duration-150 hover:border-ink-2/50 focus:border-primary focus:ring-[3px] focus:ring-primary/20 focus:outline-none sm:w-[145px]";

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
  } = app;

  const [session, setSession] = useState<TutorSession | null>(null);
  const [preview, setPreview] = useState<PromptPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [forgetting, setForgetting] = useState(false);
  const [ledgerKey, setLedgerKey] = useState(0);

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
      const chapter = chapterRef.current || "auto";
      const data = await postJson<TutorSession>("/api/tutor/open", {
        ...(subjectRef.current ? { subjectId: subjectRef.current } : {}),
        chapterId: chapter,
        // the legacy topic hint only applies while the chapter is on Auto (Arjun's "Fractions" demo)
        topic: chapter === "auto" ? topic : "auto",
        sessionDate,
        language: lang,
        memoryEnabled,
      });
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
        toast.error("Could not open the session", { description: msg });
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

  const fillWrong = useCallback(() => {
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
    setFeedback(null);
    setTopic("auto");
    setChapterId("auto");
    setSessionDate(addDays(sessionDate, 3));
  }, [setTopic, setChapterId, setSessionDate, sessionDate]);

  // Step 3 re-runs the briefing for the auto-targeted question; it only moves the date if
  // step 2 (Return) hasn't happened yet, so "3 days ago" stays true.
  const recall = useCallback(() => {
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
      toast.success("Test cohort reset", { description: "15 synthetic students restored" });
      setFeedback(null);
      setAnswer("");
      setReasoning("");
      setTopic("auto");
      setChapterId("auto");
      setSessionDate(initialSessionDate(studentId));
      await app.reloadBootstrap();
      refreshSession();
    } catch (err) {
      toast.error("Reset failed", { description: errorMessage(err) });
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
      toast.success("Personal memory erased", {
        description: res.geniffyForgotten ? "Cloud and local history cleared" : "Local history cleared",
      });
      setFeedback(null);
      setAnswer("");
      setReasoning("");
      setTopic("auto");
      await app.reloadBootstrap();
      refreshSession();
    } catch (err) {
      toast.error("Forget failed", { description: errorMessage(err) });
    } finally {
      setForgetting(false);
    }
  };

  const submit = async () => {
    const q = session?.question;
    if (!q) return;
    const submittedAnswer = answer.trim();
    const submittedReasoning = reasoning.trim();
    setSubmitting(true);
    try {
      const res = await postJson<AttemptResult>("/api/tutor/attempt", {
        questionId: q.id,
        studentAnswer: submittedAnswer,
        reasoning: submittedReasoning,
        sessionDate,
        language: lang,
        memoryEnabled,
      });
      const notes: string[] = [];
      if (res.diagnosis && res.diagnosis.source !== "correct") {
        const how = {
          trap_answer: "Matched common mistake pattern",
          reasoning_keyword: `Detected in your reasoning (“${res.diagnosis.matchedKeyword}”)`,
          question_target: "Matched topic pattern",
        }[res.diagnosis.source];
        notes.push(how);
      }
      notes.push(res.saved ? t("saveOn") : t("saveOff"));
      setFeedback({
        ok: res.attempt.correct,
        submittedAnswer,
        text: res.feedback,
        notes,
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
      announceAttempt(res, lang);
      setLedgerKey((k) => k + 1);
      await Promise.all([openSession(), app.reloadBootstrap()]);
    } catch (err) {
      setFeedback({ ok: false, submittedAnswer, text: errorMessage(err), notes: [] });
    } finally {
      setSubmitting(false);
    }
  };

  const chapters = session?.scope?.chapters ?? [];
  const trapCounts = session?.student.subjectTrapCounts ?? {};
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
    <main id="main-content">
      {/* Narrow-viewport walkthrough ribbon (<1024px); desktop renders inline inside the single h-14 navbar */}
      <div className="lg:hidden">
        <DemoRibbon
          steps={steps}
          isArjun={studentId === "arjun"}
          trapHint={trapHint}
          onFillWrong={fillWrong}
          onAdvance={advance}
          onFillRight={fillRight}
          onReset={resetCohort}
          busy={busy || loading || submitting}
        />
      </div>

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
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-white/80 px-3 py-2">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="marginalia hidden sm:inline">01 / PRACTICE</span>
              <h1 className="font-editorial truncate text-base font-semibold tracking-[-0.01em] text-foreground">
                {subjectName(bootstrap, activeSubject, lang) || "…"}
              </h1>
              <span className="truncate text-xs font-semibold text-muted-foreground">{examName(bootstrap, examId, lang)}</span>
            </div>
            <SyllabusPdfButtons examId={examId} subjectId={activeSubject} compact />
          </div>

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
            onSubmit={submit}
            submitting={submitting}
            feedback={feedback}
          />

          <PromptInspector preview={preview} />
        </div>

        {/* Right Rail (35%): Light Swiss Memory Margin Rail */}
        <ActiveMemoryDrawer
          studentId={studentId}
          studentName={session?.student.name ?? studentId}
          student={session?.student ?? null}
          refreshKey={ledgerKey}
          onOpenVault={() => setMemoryVaultOpen(true)}
          onForget={handleForgetMe}
          forgetting={forgetting}
        />
      </div>

      <AskChatbotWidget mode="student" examId={examId} subjectId={activeSubject} chapterId={chapterId} />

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
  counts: Partial<Record<SubjectId, { active: number; mastered: number }>>;
  onChoose: (s: SubjectId) => void;
  disabled: boolean;
}) {
  const { t, lang, bootstrap } = useApp();
  return (
    <ul className="flex gap-1.5 lg:flex-col lg:gap-1" data-testid="subject-switcher">
      {subjects.map((sid) => {
        const on = sid === active;
        const n = counts[sid]?.active ?? 0;
        return (
          <li key={sid} className="shrink-0 lg:shrink">
            <button
              type="button"
              aria-current={on ? "page" : undefined}
              data-subject={sid}
              disabled={disabled && !on}
              onClick={() => !on && onChoose(sid)}
              className={cn(
                "flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5 text-left text-xs font-semibold whitespace-nowrap transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 lg:whitespace-normal",
                on ? "border-primary bg-cobalt-tint text-cobalt-ink" : "border-border bg-background text-ink-2 hover:border-line-2 hover:bg-white"
              )}
            >
              <span className="min-w-0 leading-tight lg:[overflow-wrap:anywhere]" lang={lang === "bn" ? "bn" : undefined}>
                {subjectName(bootstrap, sid, lang)}
              </span>
              <span
                className={cn(
                  "tnum shrink-0 rounded-[5px] px-1.5 py-px font-mono text-[0.64rem] font-bold",
                  n > 0 ? "bg-amber-tint text-terra" : "bg-emerald-tint text-emerald"
                )}
              >
                {n > 0 ? `${n} ${t("subjectActive")}` : `${t("subjectClear")} ✓`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function announceAttempt(res: AttemptResult, lang: "en" | "bn") {
  const bn = lang === "bn";
  if (!res.saved) {
    toast(bn ? "গ্রেড হয়েছে — সেভ হয়নি" : "Checked — not saved", {
      description: bn ? "তুলনার জন্য মেমরি বন্ধ" : "Memory is paused for comparison",
    });
    return;
  }
  const title = res.misconceptionDef ? (bn ? res.misconceptionDef.titleBn : res.misconceptionDef.titleEn) : "";
  const m = res.misconceptionState;
  switch (res.masteryAction) {
    case "retired_mastered":
      toast.success(bn ? "ভুলটি রিটায়ার্ড" : "Concept mastered", {
        description: `${title} · 2/2 consecutive solves · retired from active drills`,
        duration: 5000,
      });
      break;
    case "flagged":
      toast(bn ? "ভুলটি মেমরিতে সেভ হয়েছে" : "Saved to mistake memory", {
        description: `${title} · will resurface in future review`,
      });
      break;
    case "progress":
      toast.success(bn ? `স্ট্রিক ${m?.streak}/${m?.required}` : `Streak ${m?.streak}/${m?.required}`, {
        description: bn ? `${title} · আর একটি সঠিক উত্তরেই রিটায়ার` : `${title} · one more solve retires it`,
      });
      break;
    default:
      toast.success(bn ? "সঠিক" : "Correct");
  }
}
