import { ChevronDown, RefreshCw, Volume2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { asUser, postJson } from "@/lib/api";
import { addDays, errorMessage, speak } from "@/lib/helpers";
import type { AskResult, AttemptResult, PromptPreview, TutorSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DEMO_START_DATE, useApp } from "@/state/app-state";
import { DemoRibbon, type StepStates } from "./demo-ribbon";
import { MisconceptionTracker, PipelineLedger, RecentAttempts } from "./right-rail";
import { TutorCard, type Feedback } from "./tutor-card";

const fieldClass =
  "h-10 w-full min-w-0 rounded-[9px] border border-line-2 bg-white px-3 text-[0.92rem] font-medium text-foreground transition-[border-color,box-shadow] duration-150 hover:border-faint focus:border-primary focus:ring-[3px] focus:ring-primary/30 focus:outline-none";

export function StudentTab() {
  const app = useApp();
  const { t, lang, studentId, setStudentId, topic, setTopic, sessionDate, setSessionDate, memoryEnabled, chipLang, sessionNonce, refreshSession, bootstrap } = app;

  const [session, setSession] = useState<TutorSession | null>(null);
  const [preview, setPreview] = useState<PromptPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ledgerKey, setLedgerKey] = useState(0);
  const pendingFill = useRef<"wrong" | null>(null);
  const requestId = useRef(0);

  const openSession = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const data = await asUser(studentId, () =>
        postJson<TutorSession>("/api/tutor/open", { topic, sessionDate, language: lang, memoryEnabled })
      );
      if (id !== requestId.current) return; // a newer request superseded this one
      setSession(data);
      setPreview(data.memoryPromptPreview);
      setLedgerKey((k) => k + 1);
      if (pendingFill.current === "wrong") {
        pendingFill.current = null;
        const chips = data.question.reasoningChips[chipLang ?? lang] ?? data.question.reasoningChips.en;
        setAnswer(data.question.commonTrapAnswers[0] ?? "");
        setReasoning(chips[0] ?? "");
      }
    } catch (err) {
      if (id === requestId.current) toast.error("Could not open the session", { description: errorMessage(err) });
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [studentId, topic, sessionDate, lang, memoryEnabled, chipLang]);

  // reopen whenever any session input changes (same triggers as the original app)
  useEffect(() => {
    void openSession();
    // chipLang only affects demo pre-fill, not the session itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, topic, sessionDate, lang, memoryEnabled, sessionNonce]);

  // feedback belongs to one student + memory mode; drop it when either changes (as the original app did)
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

  // ---- demo script ----
  const fillWrong = () => {
    pendingFill.current = "wrong";
    setFeedback(null);
    setStudentId("arjun");
    setTopic("Fractions");
    setSessionDate(DEMO_START_DATE);
    refreshSession();
  };
  const advance = () => {
    setFeedback(null);
    setTopic("auto");
    setSessionDate(addDays(sessionDate, 3));
  };
  const fillRight = () => {
    const q = session?.question;
    if (!q) return;
    const chips = q.reasoningChips[chipLang ?? lang] ?? q.reasoningChips.en;
    setAnswer(q.canonicalAnswer);
    setReasoning(chips[1] ?? "");
  };
  const reset = async () => {
    setBusy(true);
    try {
      await asUser(studentId, () => postJson("/api/demo/reset"));
      toast.success("Test cohort reset", { description: "14 synthetic students restored" });
      setFeedback(null);
      setAnswer("");
      setReasoning("");
      setTopic("auto");
      setSessionDate(DEMO_START_DATE);
      await app.reloadBootstrap();
      refreshSession();
    } catch (err) {
      toast.error("Reset failed", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  // ---- submit ----
  const submit = async () => {
    const q = session?.question;
    if (!q) return;
    setSubmitting(true);
    try {
      const res = await asUser(studentId, () =>
        postJson<AttemptResult>("/api/tutor/attempt", {
          questionId: q.id,
          studentAnswer: answer,
          reasoning,
          sessionDate,
          language: lang,
          memoryEnabled,
        })
      );
      const notes: string[] = [];
      if (res.attempt.geniffySourceId) notes.push(`Geniffy source saved: ${res.attempt.geniffySourceId}`);
      if (res.diagnosis && res.diagnosis.source !== "correct") {
        const how = {
          trap_answer: "known trap answer",
          reasoning_keyword: `reasoning keyword "${res.diagnosis.matchedKeyword}" (${res.diagnosis.language})`,
          question_target: "question's target trap",
        }[res.diagnosis.source];
        notes.push(`Deterministic diagnosis: ${res.diagnosis.misconceptionId} · via ${how}`);
      }
      notes.push(res.saved ? t("saveOn") : t("saveOff"));
      setFeedback({ ok: res.attempt.correct, text: res.feedback, notes });
      setPreview(res.memoryPromptPreview);
      setAnswer("");
      setReasoning("");
      announceAttempt(res, lang);
      setLedgerKey((k) => k + 1); // show pending_write now, not after the (LLM-backed) reopen
      await openSession();
    } catch (err) {
      setFeedback({ ok: false, text: errorMessage(err), notes: [] });
    } finally {
      setSubmitting(false);
    }
  };

  const students = bootstrap?.students ?? [];
  const topics = bootstrap?.topics ?? [];

  return (
    <div>
      <DemoRibbon steps={steps} onFillWrong={fillWrong} onAdvance={advance} onFillRight={fillRight} onReset={reset} busy={busy} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {/* session toolbar — quiet, not a card */}
          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_minmax(150px,0.9fr)]">
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-ink-2">
              {t("studentLabel")}
              <Select value={studentId} onValueChange={(v) => setStudentId(v)}>
                <SelectTrigger className="h-10 w-full bg-white data-[size=default]:h-10" aria-label={t("studentLabel")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.exam})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-ink-2">
              {t("topicLabel")}
              <Select value={topic} onValueChange={(v) => setTopic(v)}>
                <SelectTrigger className="h-10 w-full bg-white data-[size=default]:h-10" aria-label={t("topicLabel")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">{t("topicAuto")}</SelectItem>
                  {topics.map((tp) => (
                    <SelectItem key={tp} value={tp}>
                      {tp}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-ink-2">
              {t("dateLabel")}
              <input type="date" className={cn(fieldClass, "tnum")} value={sessionDate} onChange={(e) => e.target.value && setSessionDate(e.target.value)} />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <span className="inline-flex min-w-0 items-center gap-2 text-ink-2">
              <span className="size-[7px] shrink-0 rounded-full bg-emerald" aria-hidden="true" />
              {t("memorySpace")}
              <code className="rounded bg-paper-2 px-1.5 font-mono text-xs">{session?.student.space ?? `student_${studentId}`}</code>
            </span>
            <span className="min-w-0 flex-auto text-muted-foreground">{session ? `${session.student.name} · ${session.student.exam}` : ""}</span>
            <Button className="w-full sm:w-auto" onClick={() => refreshSession()} disabled={loading}>
              <RefreshCw className={cn(loading && "animate-spin")} aria-hidden="true" />
              {t("refreshBriefingBtn")}
            </Button>
          </div>

          <TutorCard
            session={session}
            loading={loading}
            answer={answer}
            setAnswer={setAnswer}
            reasoning={reasoning}
            setReasoning={setReasoning}
            onSubmit={submit}
            submitting={submitting}
            feedback={feedback}
          />

          <AskCard />
          <PromptInspector preview={preview} />
        </div>

        <aside className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-1" aria-label="Memory status">
          <div className="md:col-span-2 lg:col-span-1">
            <PipelineLedger refreshKey={ledgerKey} />
          </div>
          <MisconceptionTracker student={session?.student ?? null} />
          <RecentAttempts student={session?.student ?? null} />
        </aside>
      </div>
    </div>
  );
}

function announceAttempt(res: AttemptResult, lang: "en" | "bn") {
  const bn = lang === "bn";
  if (!res.saved) {
    toast(bn ? "গ্রেড হয়েছে — সেভ হয়নি" : "Graded — not saved", { description: bn ? "তুলনার জন্য মেমরি বন্ধ" : "Memory is OFF for this comparison" });
    return;
  }
  const title = res.misconceptionDef ? (bn ? res.misconceptionDef.titleBn : res.misconceptionDef.titleEn) : "";
  const m = res.misconceptionState;
  switch (res.masteryAction) {
    case "retired_mastered":
      toast.success(bn ? "ভুলটি রিটায়ার্ড" : "Misconception retired", {
        description: `${title} · 2/2 correct · Geniffy correct() queued`,
        duration: 6000,
      });
      break;
    case "flagged":
      toast(bn ? "ভুলটি মেমরিতে সেভ হচ্ছে" : "Mistake saved to memory", {
        description: `${title} · extracting in the background (${res.attempt.memoryStatus})`,
      });
      break;
    case "progress":
      toast.success(bn ? `স্ট্রিক ${m?.streak}/${m?.required}` : `Streak ${m?.streak}/${m?.required}`, {
        description: bn ? `${title} · আর একটি সঠিক উত্তরেই রিটায়ার` : `${title} · one more correct answer retires it`,
      });
      break;
    default:
      toast.success(bn ? "সঠিক" : "Correct");
  }
}

function AskCard() {
  const { t, lang, studentId, memoryEnabled } = useApp();
  const [question, setQuestion] = useState("");
  const [res, setRes] = useState<AskResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      setRes(await asUser(studentId, () => postJson<AskResult>("/api/tutor/ask", { question, language: lang, memoryEnabled })));
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-4 rounded-[14px] border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-bold">{t("askTitle")}</h3>
        <span className="text-sm text-muted-foreground">{t("askReadOnly")}</span>
      </div>
      <form onSubmit={ask} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          className={cn(fieldClass, "flex-1")}
          value={question}
          maxLength={500}
          autoComplete="off"
          onChange={(e) => setQuestion(e.target.value)}
          aria-label="Ask the tutor a question"
          placeholder="e.g. Why is (a + b)² not a² + b²?  /  What mistake did I make last time?"
        />
        <Button type="submit" variant="outline" className="h-10 bg-white" disabled={busy}>
          {t("askBtn")}
        </Button>
      </form>
      {(res || err) && (
        <div className="mt-3 rounded-[10px] bg-paper px-3.5 py-3" aria-live="polite">
          <p className="mb-2 max-w-[70ch] whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">{err ?? res?.answer}</p>
          {res && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">
                {[res.memoryEnabled ? (res.usedMemory ? "used your memory" : "memory empty") : "memory off", res.source === "llm" ? "LLM" : "offline engine", "not saved"].join(" · ")}
              </span>
              <Button variant="ghost" size="sm" onClick={() => speak(res.answer, lang)}>
                <Volume2 aria-hidden="true" />
                {t("readAloud")}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function PromptInspector({ preview }: { preview: PromptPreview | null }) {
  const { lang } = useApp();
  const off = lang === "bn" ? "(মেমরি বন্ধ — কিছু recall করা হয়নি)" : "(memory off — nothing recalled)";
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mt-4 rounded-[14px] border p-5">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-sm font-semibold text-ink-2">
        <span>
          Inspect server system prompt &amp; <code className="rounded bg-paper-2 px-1 font-mono text-xs">&lt;memory&gt;</code> tags (from Geniffy briefing)
        </span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="min-w-0">
            <h4 className="mb-1.5 text-sm font-bold">
              Student briefing <code className="font-mono text-xs">space_for(student).briefing()</code>
            </h4>
            <pre className="code-block">{preview ? (preview.studentBriefing ?? off) : "No briefing loaded yet."}</pre>
          </div>
          <div className="min-w-0">
            <h4 className="mb-1.5 text-sm font-bold">
              Shared batch briefing <code className="font-mono text-xs">batch_madhyamik_2026</code>
            </h4>
            <pre className="code-block">{preview ? (preview.batchBriefing ?? off) : "No batch briefing loaded yet."}</pre>
          </div>
        </div>
        <h4 className="mt-3 mb-1.5 text-sm font-bold">Full system prompt sent to the tutor</h4>
        <pre className="code-block">{preview?.systemPrompt ?? ""}</pre>
      </CollapsibleContent>
    </Collapsible>
  );
}
