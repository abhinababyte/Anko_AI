import { Loader2, Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ErrorBanner, Tag } from "@/components/bits";
import { MemoryText } from "@/components/memory-text";
import { Skeleton } from "@/components/skeleton";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api";
import { errorMessage } from "@/lib/helpers";
import type { I18nKey } from "@/lib/i18n";
import type { GeniffyStatus, MemoryQueryResponse } from "@/lib/types";
import { useApp } from "@/state/app-state";

/** Same cap as the server (src/memory.ts). */
const MAX_QUESTION_CHARS = 400;
const STARTERS: I18nKey[] = ["vaultAskChip1", "vaultAskChip2", "vaultAskChip3"];

/**
 * "Ask What Geniffy Remembers": one live, read-only POST /api/memory/query per question. The recalled
 * text is kept visibly apart from the local mastery tracker, which alone decides what counts as mastered.
 */
export function MemoryQuery({
  tracker,
  onStatus,
}: {
  /** counts from the local tracker; null while the vault is still loading */
  tracker: { active: number; mastered: number } | null;
  onStatus: (status: GeniffyStatus) => void;
}) {
  const { t } = useApp();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<MemoryQueryResponse | null>(null);
  const [error, setError] = useState<{ message: string; question: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const ask = async (raw: string) => {
    const q = raw.trim();
    if (!q || busy) return;
    const ctrl = new AbortController();
    request.current = ctrl;
    setQuestion(q);
    setBusy(true);
    setError(null);
    try {
      const res = await postJson<MemoryQueryResponse>("/api/memory/query", { question: q }, { signal: ctrl.signal });
      if (ctrl.signal.aborted) return;
      setAnswer(res);
      onStatus(res.geniffyStatus);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setAnswer(null);
      setError({ message: errorMessage(err), question: q });
    } finally {
      if (!ctrl.signal.aborted) setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(question);
  };

  return (
    <section aria-labelledby="vault-ask-title" data-testid="memory-query" className="rounded-[12px] border border-line-2 bg-white p-4 sm:p-5">
      <h4 id="vault-ask-title" className="font-editorial text-lg font-semibold">
        {t("vaultAskTitle")}
      </h4>
      <p className="mt-0.5 text-xs text-muted-foreground">{t("vaultAskHint")}</p>

      <form onSubmit={submit} className="mt-3.5 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={question}
          maxLength={MAX_QUESTION_CHARS}
          onChange={(e) => setQuestion(e.target.value)}
          aria-label={t("vaultAskTitle")}
          placeholder={t("vaultAskPlaceholder")}
          className="h-10 w-full min-w-0 shrink-0 sm:w-auto sm:flex-1 rounded-[9px] border border-line-2 bg-paper px-3 font-mono text-[0.82rem] focus:border-ring focus:ring-[3px] focus:ring-ring/30 focus:outline-none"
        />
        <Button type="submit" className="h-10 shrink-0" disabled={busy || !question.trim()}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Search className="size-4" aria-hidden="true" />}
          {t("vaultAskBtn")}
        </Button>
      </form>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 font-mono text-[0.7rem] text-muted-foreground">{t("conStarters")}:</span>
        {STARTERS.map((key) => (
          <button
            key={key}
            type="button"
            disabled={busy}
            onClick={() => void ask(t(key))}
            className="min-h-8 rounded-full border border-line-2 bg-paper-2 px-3 py-1 text-left text-xs font-semibold text-ink-2 transition-colors hover:border-primary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-primary/30 focus-visible:outline-none disabled:opacity-60"
          >
            {t(key)}
          </button>
        ))}
      </div>

      <AuthorityNote tracker={tracker} />

      <div aria-live="polite" aria-busy={busy}>
        {busy ? (
          <div className="mt-4 flex flex-col gap-2">
            <span className="sr-only">{t("vaultAsking")}</span>
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-24 w-full rounded-[10px]" />
          </div>
        ) : error ? (
          <ErrorBanner className="mt-4" message={error.message} onRetry={() => void ask(error.question)} retryLabel={t("retryBtn")} />
        ) : (
          answer && <Answer answer={answer} />
        )}
      </div>
    </section>
  );
}

/** What Geniffy recalls is a best guess; what the local tracker says is the rule. Always on screen. */
function AuthorityNote({ tracker }: { tracker: { active: number; mastered: number } | null }) {
  const { t } = useApp();
  return (
    <dl className="mt-4 grid gap-2 border-t border-border pt-3 text-xs text-muted-foreground sm:grid-cols-2" data-testid="memory-authority-note">
      <div className="min-w-0">
        <dt className="font-bold text-cobalt-ink">{t("vaultContextLabel")}</dt>
        <dd>{t("vaultContextNote")}</dd>
      </div>
      <div className="min-w-0">
        <dt className="font-bold text-emerald">{t("vaultTrackerLabel")}</dt>
        <dd>
          {t("vaultTrackerNote")}
          {tracker && (
            <span className="tnum block font-semibold text-foreground">
              {t("vaultTrackerCounts").replace("{active}", String(tracker.active)).replace("{mastered}", String(tracker.mastered))}
            </span>
          )}
        </dd>
      </div>
    </dl>
  );
}

/** One retrieval, stage by stage: what was asked, what came back, what the tutor would read, how long it took. */
function Answer({ answer }: { answer: MemoryQueryResponse }) {
  const { t } = useApp();
  return (
    <ol className="mt-4 flex flex-col gap-3.5 border-t border-border pt-4" data-testid="memory-query-answer">
      <Stage n={1} name={t("conQuery")}>
        <p className="font-mono text-[0.82rem] font-semibold text-foreground [overflow-wrap:anywhere]">“{answer.question}”</p>
      </Stage>
      <Stage n={2} name={t("conRecalled")} note={t(answer.configured ? "vaultContextLabel" : "vaultOfflineLabel")}>
        <pre className="code-block">{answer.contextText.trim() ? <MemoryText text={answer.contextText.trim()} /> : t("vaultNothingRecalled")}</pre>
      </Stage>
      {answer.configured && (
        <Stage n={3} name={t("conBriefing")} note={t("vaultBriefingLabel")}>
          <pre className="code-block">{answer.briefing.trim() ? <MemoryText text={answer.briefing.trim()} /> : t("vaultNothingRecalled")}</pre>
        </Stage>
      )}
      <Stage n={answer.configured ? 4 : 3} name={t("conMeasured")}>
        <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
          {/* an offline answer never reached Geniffy, so it has no round trip to report */}
          <span data-testid="memory-query-latency">
            <Tag tone={answer.configured ? "ok" : "warn"}>{answer.configured ? `${answer.latencyMs} ms` : t("vaultOffline")}</Tag>
          </span>
          <time dateTime={answer.queriedAt}>{new Date(answer.queriedAt).toLocaleString()}</time>
        </p>
      </Stage>
    </ol>
  );
}

function Stage({ n, name, note, children }: { n: number; name: string; note?: string; children: ReactNode }) {
  return (
    <li className="min-w-0">
      <h5 className="mb-1 flex flex-wrap items-baseline gap-x-2 font-mono text-[0.72rem] font-semibold text-ink-2">
        <span className="text-primary">{n}</span>
        {name}
        {note && <span className="font-sans font-medium text-muted-foreground">{note}</span>}
      </h5>
      {children}
    </li>
  );
}
