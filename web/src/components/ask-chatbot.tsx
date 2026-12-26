import { Loader2, MessageCircleQuestion, Send, Square, Trash2, Volume2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import markUrl from "@/assets/anko-ai-mark.png";
import { ErrorBanner } from "@/components/bits";
import { VoiceMicButton, joinSpoken } from "@/components/voice-mic-button";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api";
import { chapterTitle, examName, subjectName } from "@/lib/curriculum";
import { errorMessage, speak, stopSpeaking } from "@/lib/helpers";
import type { AskResult, ExamId, Lang, SubjectId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const EASE = [0.22, 1, 0.36, 1] as const;
const MAX_CHARS = 500;

type Mode = "student" | "teacher";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  meta?: string;
}

interface TeacherAskResult {
  answer: string;
  source: "llm" | "local";
  saved: false;
  scope: { examId: ExamId | null; subjectId: SubjectId | null; chapterId: string };
}

/** The 4 class-prep prompts, worded for the teacher's locked subject (and chapter when one is chosen). */
function teacherPrompts(lang: Lang, subject: string, chapter: string): string[] {
  if (lang === "bn") {
    const where = chapter ? ` (${chapter})` : "";
    return [
      `কোন ${subject} ভুলটা সবচেয়ে বেশি ছাত্রছাত্রীর ক্ষতি করছে${where}, আর আগামীকাল ক্লাস কীভাবে শুরু করব?`,
      "প্রধান ভুলটার জন্য ২ মিনিটের বোর্ড উদাহরণ দাও — ভুল বনাম সঠিক।",
      "কারা এখনও আটকে আছে, কারা মাস্টার করেছে, আর এক্সিট প্রশ্ন কী দেব?",
      "মূল ভুলটা সহজ বাংলায় বুঝিয়ে দাও, যাতে ক্লাসে ছোট নোট লেখাতে পারি।",
    ];
  }
  const where = chapter ? ` in ${chapter}` : "";
  return [
    `Which ${subject} mistake is hurting most students${where}, and how should I open tomorrow's class?`,
    "Give a 2-minute blackboard trap vs. correct example for our top mistake.",
    "Who is still stuck, who already mastered it, and what exit check should I ask?",
    "Explain the main trap in simple বাংলা so I can dictate a short note in class.",
  ];
}

/**
 * Floating bottom-right "Ask অঙ্ক AI" chat for both workspaces.
 *  - student: POST /api/tutor/ask (read-only; recalls the student's memory, never writes it)
 *  - teacher: POST /api/teacher/ask (read-only; answers from the locked subject's batch data)
 */
export function AskChatbotWidget({
  mode,
  examId,
  subjectId,
  chapterId,
}: {
  mode: Mode;
  examId: ExamId | null;
  subjectId: SubjectId | null;
  chapterId: string;
}) {
  const { t, lang, bootstrap, memoryEnabled } = useApp();
  const bn = lang === "bn";
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const nextId = useRef(1);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const errorId = useId();

  const subject = subjectName(bootstrap, subjectId, lang);
  const exam = examName(bootstrap, examId, lang);
  const activeChapter =
    chapterId && chapterId !== "auto" && chapterId !== "all" ? bootstrap?.chapters?.find((c) => c.id === chapterId) : undefined;
  const contextPill =
    mode === "student"
      ? [subject, exam].filter(Boolean).join(" · ")
      : `${[exam, subject].filter(Boolean).join(" · ")} ${t("teacherAssistant")}`;

  const suggestions =
    mode === "student"
      ? ((examId && subjectId ? bootstrap?.askSuggestions?.[examId]?.[subjectId] : undefined) ?? []).map((s) => (bn ? s.bn : s.en))
      : teacherPrompts(lang, subject || (bn ? "এই বিষয়ের" : "this subject's"), chapterTitle(activeChapter, lang));

  // a new subject (student) starts a fresh conversation
  useEffect(() => {
    stopSpeaking();
    setSpeakingId(null);
    setMessages([]);
    setErr(null);
    setFieldError(null);
  }, [subjectId, examId, mode]);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, open]);

  const close = useCallback(() => {
    setOpen(false);
    stopSpeaking();
    setSpeakingId(null);
    launcherRef.current?.focus();
  }, []);

  const send = async (raw: string) => {
    const question = raw.trim().slice(0, MAX_CHARS);
    if (!question) {
      setFieldError(t("askEmpty"));
      inputRef.current?.focus();
      return;
    }
    if (busy) return;
    setFieldError(null);
    setErr(null);
    setInput("");
    setMessages((m) => [...m, { id: nextId.current++, role: "user", text: question }]);
    setBusy(true);
    try {
      let text: string;
      let meta: string;
      if (mode === "student") {
        const res = await postJson<AskResult>("/api/tutor/ask", {
          question,
          ...(subjectId ? { subjectId } : {}),
          ...(chapterId && chapterId !== "auto" ? { chapterId } : {}),
          language: lang,
          memoryEnabled,
        });
        text = res.answer;
        meta = res.memoryEnabled
          ? res.usedMemory
            ? t("askBotMetaPersonal")
            : t("askBotMetaNoNotes")
          : t("askBotMetaMemoryOff");
      } else {
        const res = await postJson<TeacherAskResult>("/api/teacher/ask", {
          question,
          ...(chapterId && chapterId !== "all" ? { chapterId } : {}),
          language: lang,
        });
        text = res.answer;
        meta = t("askBotMetaTeacher");
      }
      setMessages((m) => [...m, { id: nextId.current++, role: "assistant", text, meta }]);
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const toggleSpeech = (m: ChatMessage) => {
    if (speakingId === m.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    if (speak(m.text, lang, () => setSpeakingId((cur) => (cur === m.id ? null : cur)))) setSpeakingId(m.id);
  };

  const clear = () => {
    stopSpeaking();
    setSpeakingId(null);
    setMessages([]);
    setErr(null);
    setFieldError(null);
  };

  return (
    <div className="ask-chatbot print-hide" data-testid="ask-chatbot" data-mode={mode}>
      <AnimatePresence>
        {open && (
          <motion.section
            id={panelId}
            role="dialog"
            aria-modal="false"
            aria-label={t("askBotLabel")}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
            }}
            className="fixed right-4 bottom-[4.75rem] z-40 flex max-h-[min(640px,calc(100dvh-6.5rem))] w-[min(420px,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-[16px] border border-line-2 bg-white shadow-[var(--shadow-float)] sm:right-6 sm:bottom-[5.5rem] lg:w-[300px] xl:w-[340px]"
          >
            {/* Header */}
            <div className="flex items-start gap-2.5 border-b border-border bg-background/80 px-3.5 py-2.5">
              <img src={markUrl} alt="" width={47} height={35} className="mt-0.5 h-7 w-auto shrink-0 select-none" draggable={false} />
              <div className="min-w-0 flex-1">
                <h2 className="font-editorial text-[1.02rem] leading-tight font-semibold tracking-[-0.01em] text-foreground">
                  {t("askBotLabel")}
                </h2>
                {contextPill.trim() && (
                  <span className="mt-1 inline-flex max-w-full items-center truncate rounded-[6px] border border-teal-line bg-cobalt-tint px-2 py-0.5 text-[0.68rem] font-bold text-cobalt-ink">
                    {contextPill}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 && (
                  <Button type="button" variant="ghost" size="xs" className="h-7 px-2 text-xs" onClick={clear} aria-label={t("askBotClear")}>
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t("askBotClear")}</span>
                  </Button>
                )}
                <Button type="button" variant="ghost" size="xs" className="h-7 px-1.5" onClick={close} aria-label={t("askBotClose")}>
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Thread */}
            <div ref={threadRef} className="min-h-[120px] flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-paper/60 px-3.5 py-3" aria-live="polite">
              <p className="rounded-[10px] border border-dashed border-line-2 bg-white/80 px-3 py-2 text-xs leading-relaxed text-ink-2">
                {mode === "student" ? t("askBotWelcomeStudent") : t("askBotWelcomeTeacher")}
              </p>
              {messages.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <p
                      className="max-w-[85%] rounded-[12px] rounded-br-[4px] bg-primary px-3 py-2 text-[0.84rem] leading-snug whitespace-pre-line text-white [overflow-wrap:anywhere]"
                      lang={bn ? "bn" : undefined}
                    >
                      {m.text}
                    </p>
                  </div>
                ) : (
                  <div key={m.id} className="flex justify-start" data-testid="ask-bot-reply">
                    <div className="max-w-[92%] rounded-[12px] rounded-bl-[4px] border border-border bg-white px-3 py-2">
                      <p className="text-[0.84rem] leading-relaxed whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{m.text}</p>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-1.5">
                        {m.meta && <span className="text-[0.68rem] font-medium text-muted-foreground">{m.meta}</span>}
                        <button
                          type="button"
                          onClick={() => toggleSpeech(m)}
                          className="inline-flex cursor-pointer items-center gap-1 text-[0.7rem] font-semibold text-primary hover:underline"
                        >
                          {speakingId === m.id ? <Square className="size-3 fill-current" aria-hidden="true" /> : <Volume2 className="size-3.5" aria-hidden="true" />}
                          {speakingId === m.id ? t("stopAloud") : t("readAloud")}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
              {busy && (
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground" role="status">
                  <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
                  {t("askBotThinking")}
                </div>
              )}
              {err && <ErrorBanner message={err} className="text-xs" />}
            </div>

            {/* Input + demo questions below it */}
            <div className="border-t border-border bg-white px-3.5 pt-2.5 pb-3">
              <form onSubmit={onSubmit} noValidate className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <input
                    ref={inputRef}
                    value={input}
                    maxLength={MAX_CHARS}
                    autoComplete="off"
                    onChange={(e) => {
                      setInput(e.target.value);
                      if (fieldError) setFieldError(null);
                    }}
                    aria-label={t("askBotLabel")}
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={fieldError ? errorId : undefined}
                    placeholder={mode === "student" ? t("askPlaceholder") : t("askBotPlaceholderTeacher")}
                    disabled={busy}
                    className={cn(
                      "h-9 w-full rounded-[9px] border bg-background px-3 text-[0.84rem] outline-none transition-[border-color,box-shadow] focus:border-ring focus:ring-[3px] focus:ring-ring/20",
                      fieldError ? "border-destructive" : "border-line-2"
                    )}
                  />
                  {fieldError && (
                    <p id={errorId} role="alert" className="mt-1 text-xs font-semibold text-destructive">
                      {fieldError}
                    </p>
                  )}
                </div>
                <VoiceMicButton
                  compact
                  langMode={lang}
                  disabled={busy}
                  onTranscript={(text) => {
                    setInput(joinSpoken(input, text, MAX_CHARS));
                    if (fieldError) setFieldError(null);
                  }}
                />
                <Button type="submit" size="sm" className="h-9 shrink-0 px-3" disabled={busy} aria-label={t("askBotSend")}>
                  {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Send className="size-3.5" aria-hidden="true" />}
                </Button>
              </form>

              {suggestions.length > 0 && (
                <div className="mt-2.5">
                  <span className="text-[0.7rem] font-bold text-ink-2">
                    {mode === "student" ? t("askSuggestionsLabel") : t("teacherPromptsLabel")}
                  </span>
                  <div className="mt-1.5 flex max-h-[9.5rem] flex-wrap gap-1.5 overflow-y-auto">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={busy}
                        data-testid="ask-suggestion"
                        lang={bn ? "bn" : undefined}
                        onClick={() => void send(s)}
                        className="inline-flex min-h-7 max-w-full cursor-pointer items-start gap-1.5 rounded-[12px] border border-line-2 bg-paper px-2.5 py-1 text-left text-[0.74rem] leading-snug text-ink-2 transition-colors [overflow-wrap:anywhere] hover:border-primary hover:bg-white hover:text-foreground active:scale-[0.98] disabled:opacity-60"
                      >
                        <MessageCircleQuestion className="mt-px size-3 shrink-0 text-primary" aria-hidden="true" />
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Launcher */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={t("askBotLabel")}
        data-testid="ask-chatbot-launcher"
        className={cn(
          "fixed right-4 bottom-4 z-40 inline-flex size-12 cursor-pointer items-center justify-center gap-2 rounded-full border text-sm lg:w-auto lg:py-1.5 lg:pr-4 lg:pl-2 font-bold shadow-[var(--shadow-float)] transition-[background-color,border-color,transform] duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:right-6 sm:bottom-6",
          open ? "border-primary bg-primary text-white" : "border-teal-line bg-white text-foreground hover:border-primary"
        )}
      >
        <span className={cn("grid size-9 place-items-center rounded-full", open ? "bg-white" : "bg-cobalt-tint")}>
          <img src={markUrl} alt="" width={47} height={35} className="h-5 w-auto select-none" draggable={false} />
        </span>
        <span className="hidden whitespace-nowrap lg:inline">
          Ask <span lang="bn" className="font-bengali">অঙ্ক</span> AI
        </span>
      </button>
    </div>
  );
}
