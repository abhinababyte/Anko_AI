import NumberFlow from "@number-flow/react";
import { RotateCcw, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Empty, ItemCard, SectionTitle, Tag } from "@/components/bits";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiError, api, asUser } from "@/lib/api";
import { errorMessage, shortDate } from "@/lib/helpers";
import type { CorrectResponse, InspectedMemory, Inspection, UiMisconception } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const ENGINE: Record<string, string> = {
  gemini: "Engine: Gemini LLM + memory",
  openai: "Engine: OpenAI LLM + memory",
  "adaptive-local": "Engine: deterministic local (EN/বাংলা)",
};

type Note = { kind: "ok" | "warn" | "err"; text: string } | null;

export function MemoryTab() {
  const { studentId, refreshSession, setGeniffy } = useApp();
  const [data, setData] = useState<Inspection | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await asUser(studentId, () => api<Inspection>("/api/memory/inspect"));
      setData(d);
      setGeniffy(d.geniffyStatus);
    } catch (err) {
      setNote({ kind: "err", text: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [studentId, setGeniffy]);

  useEffect(() => {
    setNote(null);
    void load();
  }, [load]);

  const forget = async () => {
    const space = data?.student.space ?? `student_${studentId}`;
    try {
      const res = await asUser(studentId, () => api<{ geniffyForgotten: boolean }>("/api/memory/me", { method: "DELETE" }));
      const text = res.geniffyForgotten
        ? `Forgot ${space}: Geniffy space and local history erased.`
        : `Local history for ${studentId} erased. Geniffy is not configured, so no remote space was touched.`;
      setNote({ kind: res.geniffyForgotten ? "ok" : "warn", text });
      toast.success("Memory space erased", { description: res.geniffyForgotten ? `${space} · Geniffy + local history` : "Local history only — no Geniffy key configured" });
      await load();
      refreshSession(); // student tab reopens on a clean slate (no evidence card, no targeting)
    } catch (err) {
      setNote({ kind: "err", text: `Forget failed: ${errorMessage(err)}` });
      toast.error("Forget failed", { description: errorMessage(err) });
    }
  };

  const g = data?.geniffy;
  const status = data?.geniffyStatus;
  const e = status?.lastError;
  const audit = e
    ? `Last Geniffy error: ${e.op}${e.status ? ` · HTTP ${e.status}` : ""}${e.requestId ? ` · X-Request-ID ${e.requestId}` : ""} · ${shortDate(e.at)}${g?.exportError ? ` · export: ${g.exportError}` : ""}`
    : status?.lastOkAt
      ? `Last successful Geniffy call: ${new Date(status.lastOkAt).toLocaleString()}`
      : "No Geniffy calls yet.";
  const active = data?.activeMemories ?? [];
  const retired = data?.retiredMemories ?? [];
  const localActive = data?.localMisconceptions.active ?? [];
  const localMastered = data?.localMisconceptions.mastered ?? [];

  return (
    <section className="rounded-[14px] border bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
      <SectionTitle eyebrow="Transparent memory inspector" title="What Do You Remember?">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="bg-white" onClick={() => void load()} disabled={loading}>
            <RotateCcw className={cn(loading && "animate-spin")} aria-hidden="true" />
            Refresh Memory
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="border-[#e9b8c0] bg-white text-destructive hover:bg-destructive hover:text-white">
                <Trash2 aria-hidden="true" />
                Forget Me (Erase Space)
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Forget {studentId}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently erases the Geniffy space <code className="font-mono">{data?.student.space ?? `student_${studentId}`}</code> and this student's local history
                  (attempts, streaks, mastered records). The shared batch syllabus is not touched. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep memory</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void forget()}>
                  Erase {data?.student.space ?? `student_${studentId}`}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SectionTitle>
      <p className="mt-1 text-sm text-muted-foreground">
        Live inspection via Geniffy <Code>context()</Code>, <Code>memories.list()</Code>, <Code>export()</Code> and <Code>sources.list()</Code>.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-[10px] bg-paper px-3 py-2.5" aria-live="polite">
        <Chip>
          Space <Code>{data?.student.space ?? `student_${studentId}`}</Code>
        </Chip>
        <Chip tone={g?.configured ? "ok" : "warn"}>
          {g ? (g.configured ? `Geniffy: connected${status?.region ? ` (${status.region})` : ""}` : "Geniffy: off (local cache only)") : "Geniffy: …"}
        </Chip>
        <Chip>{data ? ENGINE[data.llmMode] : "Engine: …"}</Chip>
        <span className="min-w-0 font-mono text-[0.7rem] text-muted-foreground [overflow-wrap:anywhere]">{data ? audit : ""}</span>
      </div>

      <AnimatePresence>
        {note && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn(
              "mt-4 rounded-[10px] px-3.5 py-2.5 text-sm font-semibold",
              note.kind === "ok" && "bg-emerald-tint text-emerald",
              note.kind === "warn" && "bg-amber-tint text-amber",
              note.kind === "err" && "bg-[#fbe8eb] text-destructive"
            )}
          >
            {note.text}
          </motion.p>
        )}
      </AnimatePresence>

      <h3 className="mt-5 mb-2 text-base font-bold">
        Geniffy <Code>context()</Code> summary
      </h3>
      <pre className="code-block">{g?.contextText || (data ? "(empty)" : "Loading…")}</pre>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <ColumnTitle tone="terra" count={active.length}>
            Active Memories
          </ColumnTitle>
          <p className="text-sm text-muted-foreground">
            Included in <Code>&lt;memory&gt;</Code> briefings. Wrong? Correct or retire it here.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {data && active.length === 0 && (
              <Empty>
                {g?.configured
                  ? "No active Geniffy memories yet (extraction takes ~15–45 s after saving an attempt)."
                  : "Add a Geniffy key to .env to see live memories. The local tracker below is what this session knows."}
              </Empty>
            )}
            <AnimatePresence initial={false}>
              {active.map((m) => (
                <ActiveMemory key={m.id} m={m} onCorrected={(d, text) => (setData(d), setNote({ kind: "ok", text }))} onNote={setNote} />
              ))}
            </AnimatePresence>
            {localActive.length > 0 && <h4 className="eyebrow mt-3 text-muted-foreground">Local tracker — still active</h4>}
            {localActive.map((m) => (
              <LocalMisconception key={m.misconceptionId} m={m} />
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <ColumnTitle tone="emerald" count={retired.length + localMastered.length}>
            Mastered &amp; Retired History
          </ColumnTitle>
          <p className="text-sm text-muted-foreground">Excluded from future drills, kept as an audit trail.</p>
          <div className="mt-3 flex flex-col gap-2">
            {data && retired.length + localMastered.length === 0 && <Empty>Nothing retired yet.</Empty>}
            {retired.map((m) => (
              <ItemCard key={m.id} accent="emerald" dashed>
                <div className="flex items-start justify-between gap-2">
                  <strong className="tnum min-w-0 text-sm">
                    #{m.id} · {m.kind || "memory"} · {shortDate(m.saidAt)}
                  </strong>
                  <Tag tone="mastered">{m.status || "retired"}</Tag>
                </div>
                <span className="text-sm">{m.text}</span>
                {m.quote && <span className="text-sm text-muted-foreground italic">“{m.quote}”</span>}
              </ItemCard>
            ))}
            {localMastered.map((m) => (
              <LocalMisconception key={m.misconceptionId} m={m} mastered />
            ))}
          </div>
        </div>
      </div>

      <h3 className="mt-6 mb-2 flex flex-wrap items-baseline gap-2 text-base font-bold">
        Saved Sources <span className="text-sm font-medium text-muted-foreground">dates &amp; extraction status</span>
      </h3>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
        {data && (g?.sources ?? []).length === 0 && <Empty>No Geniffy sources in this space yet.</Empty>}
        {(g?.sources ?? []).map((s) => (
          <ItemCard key={s.id} accent="line">
            <div className="flex items-start justify-between gap-2">
              <strong className="min-w-0 text-sm">{s.title || s.id}</strong>
              <Tag tone={s.status === "learned" ? "mastered" : s.status === "failed" ? "err" : "flight"}>{s.status}</Tag>
            </div>
            <span className="tnum text-sm text-muted-foreground">
              said {shortDate(s.saidAt)}
              {s.externalId ? ` · ${s.externalId}` : ""}
            </span>
          </ItemCard>
        ))}
      </div>
    </section>
  );
}

function ActiveMemory({ m, onCorrected, onNote }: { m: InspectedMemory; onCorrected: (d: Inspection, text: string) => void; onNote: (n: Note) => void }) {
  const { studentId } = useApp();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const correctionText = text.trim();
    if (!correctionText) return;
    setBusy(true);
    try {
      const res = await asUser(studentId, () =>
        api<CorrectResponse>("/api/memory/correct", { method: "POST", body: JSON.stringify({ memoryId: m.id, correctionText }) })
      );
      onCorrected(res.inspection, `Memory #${m.id} corrected — the wrong version is retired and kept in history.`);
      toast.success("Memory corrected", { description: `#${m.id} retired — kept in the audit trail` });
    } catch (err) {
      const body = err instanceof ApiError ? (err.body as Partial<CorrectResponse> | null) : null;
      if (body?.inspection) onCorrected(body.inspection, "");
      onNote(body?.result?.missing ? { kind: "warn", text: `Memory #${m.id} no longer exists in your space.` } : { kind: "err", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25 }}>
      <ItemCard>
        <div className="flex items-start justify-between gap-2">
          <strong className="tnum min-w-0 text-sm">
            #{m.id} · {m.kind || "memory"} · {shortDate(m.saidAt)}
          </strong>
          <Button variant="ghost" size="xs" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            Correct / Retire
          </Button>
        </div>
        <span className="text-sm">{m.text}</span>
        {m.quote && <span className="text-sm text-muted-foreground italic">“{m.quote}”</span>}
        <AnimatePresence initial={false}>
          {open && (
            <motion.form
              onSubmit={save}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-2 flex flex-col gap-2 rounded-lg bg-paper p-2.5">
                <textarea
                  autoFocus
                  rows={2}
                  maxLength={2000}
                  value={text}
                  onChange={(ev) => setText(ev.target.value)}
                  aria-label={`Correction for memory ${m.id}`}
                  placeholder="What is actually true? (this replaces the wrong memory)"
                  className="w-full resize-y rounded-[9px] border border-line-2 bg-white px-3 py-2 text-sm focus:border-primary focus:ring-[3px] focus:ring-primary/30 focus:outline-none"
                />
                <Button type="submit" size="sm" className="self-end" disabled={busy || !text.trim()}>
                  Save correction
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </ItemCard>
    </motion.div>
  );
}

function LocalMisconception({ m, mastered }: { m: UiMisconception; mastered?: boolean }) {
  const { bootstrap, lang } = useApp();
  const def = bootstrap?.misconceptions[m.misconceptionId];
  const title = def ? (lang === "bn" ? def.titleBn : def.titleEn) : m.misconceptionId;
  return (
    <ItemCard accent={mastered ? "emerald" : "terra"} dashed={mastered}>
      <strong className="text-sm">{mastered ? `✓ ${title}` : title}</strong>
      <span className="tnum text-sm text-muted-foreground">
        {mastered ? `mastered ${m.masteredDate || ""} · local record` : `streak ${m.streak}/${m.required || 2} · first seen ${m.firstSeenDate} · local record`}
      </span>
    </ItemCard>
  );
}

function ColumnTitle({ tone, count, children }: { tone: "terra" | "emerald"; count: number; children: React.ReactNode }) {
  return (
    <h3 className={cn("mb-2 flex items-center gap-2 border-b-2 pb-2 text-base font-bold", tone === "terra" ? "border-terra" : "border-emerald")}>
      {children}
      <Tag tone={tone === "terra" ? "active" : "mastered"}>
        <NumberFlow value={count} />
      </Tag>
    </h3>
  );
}

function Chip({ tone, children }: { tone?: "ok" | "warn"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border bg-white px-2.5 py-0.5 text-xs font-semibold",
        tone === "ok" && "border-emerald-line text-emerald",
        tone === "warn" && "border-amber-line text-amber",
        !tone && "border-line-2"
      )}
    >
      {children}
    </span>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-paper-2 px-1 font-mono text-[0.8em] [overflow-wrap:anywhere]">{children}</code>;
}
