import { Loader2, Square, Volume2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorBanner } from "@/components/bits";
import { TextInput } from "@/components/field-controls";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api";
import { errorMessage, speak, stopSpeaking } from "@/lib/helpers";
import type { AskResult } from "@/lib/types";
import { useApp } from "@/state/app-state";

export function AskCard() {
  const { t, lang, memoryEnabled } = useApp();
  const [question, setQuestion] = useState("");
  const [res, setRes] = useState<AskResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setFieldError(lang === "bn" ? "একটি প্রশ্ন লিখুন।" : "Type a maths question first.");
      return;
    }
    setBusy(true);
    setErr(null);
    setFieldError(null);
    try {
      setRes(await postJson<AskResult>("/api/tutor/ask", { question: trimmed, language: lang, memoryEnabled }));
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleSpeech = () => {
    if (!res) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (speak(res.answer, lang, () => setSpeaking(false))) {
      setSpeaking(true);
    }
  };

  return (
    <section className="mt-5 rounded-[14px] border border-border bg-white p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-editorial text-lg font-semibold tracking-[-0.01em]">{t("askTitle")}</h3>
        <span className="text-xs font-medium text-muted-foreground">{t("askReadOnly")}</span>
      </div>
      <form onSubmit={ask} noValidate className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <TextInput
            value={question}
            maxLength={500}
            autoComplete="off"
            hasError={Boolean(fieldError)}
            errorId="ask-tutor-error"
            onChange={(e) => {
              setQuestion(e.target.value);
              if (fieldError) setFieldError(null);
            }}
            aria-label="Ask the tutor a question"
            placeholder="e.g. Why is (a + b)² not a² + b²?  /  What mistake did I make last time?"
            disabled={busy}
          />
          {fieldError && (
            <p id="ask-tutor-error" role="alert" className="text-xs font-semibold text-destructive">
              {fieldError}
            </p>
          )}
        </div>
        <Button type="submit" variant="outline" className="h-11 shrink-0 px-5" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {t("askBtn")}
        </Button>
      </form>

      {err && <ErrorBanner message={err} className="mt-3" />}

      {res && !err && (
        <div className="mt-3 rounded-[10px] border border-border bg-paper px-4 py-3" aria-live="polite">
          <p className="mb-2 max-w-[70ch] whitespace-pre-line leading-relaxed text-foreground [overflow-wrap:anywhere]">{res.answer}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2">
            <span className="text-xs font-medium text-muted-foreground">
              {[res.memoryEnabled ? (res.usedMemory ? "Personalized with your past notes" : "No prior notes yet") : "Memory paused", "Not saved to history"].join(" · ")}
            </span>
            <Button type="button" variant="ghost" size="sm" className="min-h-9" onClick={toggleSpeech}>
              {speaking ? <Square className="size-3.5 fill-current" aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
              {speaking ? t("stopAloud") : t("readAloud")}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
