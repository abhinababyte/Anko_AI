import { Mic, MicOff, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { stopSpeaking } from "@/lib/helpers";
import type { I18nKey } from "@/lib/i18n";
import type { ChipLang } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

/** The parts of the Web Speech API used here (TypeScript's DOM types don't include it). */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const LOCALE: Record<ChipLang, string> = { en: "en-IN", bn: "bn-IN", banglish: "en-IN" };
const TOAST_ID = "voice-input";

function errorKey(code: string): I18nKey {
  if (code === "not-allowed" || code === "service-not-allowed") return "voiceErrBlocked";
  if (code === "no-speech") return "voiceErrNoSpeech";
  if (code === "network") return "voiceErrNetwork";
  if (code === "audio-capture") return "voiceErrNoMic";
  return "voiceErrOther";
}

/** Browsers allow one recognition at a time, so starting one button cancels any other. */
let cancelCurrent: (() => void) | null = null;

/** Drop whatever is being heard right now, on any button; nothing more is typed. */
export function stopVoiceInput() {
  cancelCurrent?.();
}

/** Spoken text after what is already typed, with exactly one space between. */
export function joinSpoken(typed: string, spoken: string, max: number): string {
  return [typed.trimEnd(), spoken.trim()].filter(Boolean).join(" ").slice(0, max);
}

/**
 * Speech to text with the browser's own Web Speech API. One press records one phrase; only the
 * final transcript is passed on, never a partial guess. Turning `disabled` on (submitting),
 * changing the language or unmounting cancels the recording.
 */
export function VoiceMicButton({
  langMode,
  onTranscript,
  disabled = false,
  ariaLabel,
  compact = false,
  className,
}: {
  langMode: ChipLang;
  onTranscript: (text: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  /** icon only; otherwise a short label sits beside the icon */
  compact?: boolean;
  className?: string;
}) {
  const { t } = useApp();
  const supported = Boolean(recognitionClass());
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const deliver = useRef(onTranscript);
  deliver.current = onTranscript;

  const cancel = useCallback(() => {
    const r = recognition.current;
    if (!r) return;
    r.onresult = r.onerror = r.onend = null;
    recognition.current = null;
    if (cancelCurrent === cancel) cancelCurrent = null;
    setListening(false);
    r.abort();
  }, []);

  useEffect(() => cancel, [cancel, langMode, disabled]);

  const start = () => {
    const Recognizer = recognitionClass();
    if (!Recognizer) return;
    stopVoiceInput();
    stopSpeaking(); // or the microphone would hear "Read aloud"
    toast.dismiss(TOAST_ID);

    const r = new Recognizer();
    r.lang = LOCALE[langMode];
    r.continuous = false;
    r.interimResults = false;
    let taken = 0; // results already typed: some browsers send the same one again
    r.onresult = (e) => {
      const phrases: string[] = [];
      for (; taken < e.results.length && e.results[taken]!.isFinal; taken++) phrases.push(e.results[taken]![0]?.transcript.trim() ?? "");
      const text = phrases.filter(Boolean).join(" ");
      if (text) deliver.current(text);
    };
    const finish = () => {
      if (recognition.current !== r) return;
      recognition.current = null;
      if (cancelCurrent === cancel) cancelCurrent = null;
      setListening(false);
    };
    r.onerror = (e) => {
      if (e.error !== "aborted") toast.error(t(errorKey(e.error)), { id: TOAST_ID, duration: 4000 });
      finish();
    };
    r.onend = finish;

    recognition.current = r;
    cancelCurrent = cancel;
    setListening(true);
    try {
      r.start();
    } catch {
      cancel();
      toast.error(t("voiceErrOther"), { id: TOAST_ID, duration: 4000 });
    }
  };

  const onClick = () => {
    if (!supported) toast(t("voiceUnsupported"), { id: TOAST_ID, duration: 4000 });
    else if (listening) recognition.current?.stop(); // what was said so far still arrives, then onend
    else start();
  };

  const label = !supported ? t("voiceUnsupported") : listening ? t("voiceStop") : (ariaLabel ?? t("voiceStart"));
  const Icon = !supported ? MicOff : listening ? Square : Mic;
  return (
    <button
      type="button"
      data-testid="voice-mic"
      onClick={onClick}
      disabled={disabled}
      aria-disabled={!supported || undefined}
      aria-pressed={listening}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 border text-[0.7rem] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
        compact ? "size-9 rounded-[9px]" : "h-6 rounded-full px-2",
        listening
          ? "border-danger-line bg-danger-tint text-destructive motion-safe:animate-pulse"
          : supported
            ? "border-line-2 bg-white text-primary hover:border-primary hover:bg-cobalt-tint"
            : "border-border bg-paper-2 text-faint",
        className
      )}
    >
      <Icon className={cn(compact ? "size-4" : "size-3", listening && "fill-current")} aria-hidden="true" />
      {!compact && <span aria-hidden="true">{t(listening ? "voiceListening" : "voiceSpeak")}</span>}
      <span role="status" className="sr-only">
        {listening ? t("voiceListening") : ""}
      </span>
    </button>
  );
}
