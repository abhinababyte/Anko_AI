import { ImageOff, ImagePlus, Loader2, Send, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Tag } from "@/components/bits";
import { TextArea } from "@/components/field-controls";
import { Button } from "@/components/ui/button";
import { ApiError, doubtImageUrl } from "@/lib/api";
import { errorMessage } from "@/lib/helpers";
import type { I18nKey } from "@/lib/i18n";
import type { Doubt, Lang } from "@/lib/types";
import { useApp } from "@/state/app-state";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SERVER_ERRORS: Record<string, I18nKey> = {
  empty_doubt: "doubtErrEmpty",
  invalid_image: "doubtErrType",
  invalid_upload: "doubtErrType",
  image_too_large: "doubtErrSize",
  already_answered: "doubtErrAnswered",
  doubt_not_found: "doubtErrGone",
  doubts_unavailable: "doubtErrLoad",
};

export const doubtDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(lang === "bn" ? "bn-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Text and/or one photo, used for a question and for its solution. Clears itself once it has been sent. */
export function DoubtComposer({
  label,
  placeholder,
  sendLabel,
  maxLength,
  onSend,
}: {
  label: string;
  placeholder: string;
  sendLabel: string;
  maxLength: number;
  onSend: (text: string, image: File | null) => Promise<void>;
}) {
  const { t } = useApp();
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const pick = (file: File | undefined) => {
    if (picker.current) picker.current.value = ""; // the same file can be picked again
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setError(t("doubtErrType"));
    if (file.size > MAX_IMAGE_BYTES) return setError(t("doubtErrSize"));
    setError(null);
    setImage(file);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!text.trim() && !image) return setError(t("doubtErrEmpty"));
    setBusy(true);
    setError(null);
    try {
      await onSend(text.trim(), image);
      setText("");
      setImage(null);
    } catch (err) {
      const code = err instanceof ApiError ? (err.body as { error?: string } | null)?.error : undefined;
      const known = code ? SERVER_ERRORS[code] : undefined;
      setError(known ? t(known) : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-xs font-semibold text-ink-2">
        {label}
      </label>
      <TextArea
        id={id}
        value={text}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={busy}
        errorId={`${id}-error`}
        hasError={Boolean(error)}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input ref={picker} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" tabIndex={-1} aria-hidden="true" onChange={(e) => pick(e.target.files?.[0])} />
        {preview ? (
          <span className="flex min-w-0 items-center gap-2 rounded-[9px] border border-border bg-white p-1 pr-1.5">
            <img src={preview} alt={t("doubtPhotoPreview")} className="size-10 shrink-0 rounded-[6px] object-cover" />
            <span className="max-w-[130px] truncate text-xs font-medium text-ink-2">{image?.name}</span>
            <Button type="button" variant="ghost" size="icon-xs" className="active:scale-100" disabled={busy} onClick={() => setImage(null)} aria-label={t("doubtRemovePhoto")}>
              <X aria-hidden="true" />
            </Button>
          </span>
        ) : (
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Button type="button" variant="outline" size="sm" className="h-9 bg-white text-xs active:scale-100" disabled={busy} onClick={() => picker.current?.click()}>
              <ImagePlus className="text-primary" aria-hidden="true" />
              {t("doubtAddPhoto")}
            </Button>
            <span className="text-[0.7rem] text-muted-foreground">{t("doubtPhotoHint")}</span>
          </span>
        )}
        <Button type="submit" size="sm" className="ml-auto h-9 px-3.5 text-xs active:scale-100" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
          {sendLabel}
        </Button>
      </div>
    </form>
  );
}

/** A saved photo as a thumbnail; a click opens it at full size. The server checks who is asking every time. */
function DoubtPhoto({ doubt, kind }: { doubt: Doubt; kind: "question" | "solution" }) {
  const { t } = useApp();
  const [broken, setBroken] = useState(false);
  const url = doubtImageUrl(doubt.id, kind);
  const alt = t(kind === "question" ? "doubtQuestionPhoto" : "doubtSolutionPhoto");
  if (broken) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <ImageOff className="size-3.5" aria-hidden="true" />
        {t("doubtPhotoMissing")}
      </p>
    );
  }
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={`${alt}: ${t("doubtFullSize")}`}
          title={t("doubtFullSize")}
          className="mt-2 block max-w-full cursor-zoom-in overflow-hidden rounded-[9px] border border-line-2 bg-white hover:border-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <img src={url} alt={alt} loading="lazy" onError={() => setBroken(true)} className="h-28 max-w-full object-contain" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-chalkboard/75" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[60] flex items-center justify-center p-4 outline-none sm:p-10">
          <Dialog.Title className="sr-only">{alt}</Dialog.Title>
          <Dialog.Close className="absolute inset-0 cursor-zoom-out" aria-label={t("profileClose")} />
          <img src={url} alt={alt} className="relative max-h-full max-w-full rounded-[8px] bg-white object-contain shadow-[var(--shadow-float)]" />
          <Dialog.Close asChild>
            <Button variant="outline" size="icon" className="absolute top-3 right-3 bg-white" aria-label={t("profileClose")}>
              <X aria-hidden="true" />
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** One doubt: the question, and the solution once a teacher has sent it. `askedBy` is shown to teachers only. */
export function DoubtThread({ doubt, askedBy }: { doubt: Doubt; askedBy?: string }) {
  const { t, lang } = useApp();
  const answered = doubt.status === "answered";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 text-xs font-medium text-muted-foreground">
          {askedBy && <strong className="mr-1.5 text-sm font-bold text-foreground">{askedBy}</strong>}
          {doubtDate(doubt.createdAt, lang)}
        </span>
        <Tag tone={answered ? "ok" : "warn"}>{t(answered ? "doubtAnswered" : "doubtOpen")}</Tag>
      </div>
      {doubt.questionText && <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">{doubt.questionText}</p>}
      {doubt.questionImage && <DoubtPhoto doubt={doubt} kind="question" />}
      {answered && (
        <div className="mt-3 rounded-[10px] border border-emerald-line bg-emerald-tint/60 px-3 py-2.5">
          <p className="text-xs font-bold text-emerald">
            {t("doubtSolution")} · {doubt.teacherName}
            {doubt.answeredAt && <span className="font-medium"> · {doubtDate(doubt.answeredAt, lang)}</span>}
          </p>
          {doubt.solutionText && <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">{doubt.solutionText}</p>}
          {doubt.solutionImage && <DoubtPhoto doubt={doubt} kind="solution" />}
        </div>
      )}
    </>
  );
}

/** Loads now and again whenever the window is looked at, so an answer sent from another window shows up. */
export function useDoubts<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);
  const run = useRef<() => Promise<void>>(async () => {});
  run.current = async () => {
    const mine = ++latest.current;
    setLoading(true);
    try {
      const next = await load();
      if (mine !== latest.current) return;
      setData(next);
      setFailed(false);
    } catch {
      if (mine === latest.current) setFailed(true);
    } finally {
      if (mine === latest.current) setLoading(false);
    }
  };
  useEffect(() => {
    setData(null);
    void run.current();
    const onFocus = () => void run.current();
    window.addEventListener("focus", onFocus);
    return () => {
      latest.current++; // whatever is still on its way belongs to the previous subject
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);
  return { data, loading, failed, refresh: () => run.current() };
}
