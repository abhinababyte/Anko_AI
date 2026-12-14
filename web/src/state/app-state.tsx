import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { translate, type I18nKey } from "@/lib/i18n";
import type { Bootstrap, ChipLang, GeniffyStatus, Lang, LlmMode, TabId } from "@/lib/types";

/** Demo defaults kept identical to the original app.js. */
export const DEMO_START_DATE = "2026-12-10";

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: I18nKey) => string;
  tab: TabId;
  setTab: (t: TabId) => void;
  studentId: string;
  setStudentId: (id: string) => void;
  topic: string;
  setTopic: (t: string) => void;
  sessionDate: string;
  setSessionDate: (d: string) => void;
  memoryEnabled: boolean;
  setMemoryEnabled: (on: boolean) => void;
  chipLang: ChipLang | null;
  setChipLang: (l: ChipLang | null) => void;
  bootstrap: Bootstrap | null;
  reloadBootstrap: () => Promise<void>;
  geniffy: GeniffyStatus | null;
  setGeniffy: (g: GeniffyStatus) => void;
  llmMode: LlmMode;
  /** bump to force the student tab to reopen its session */
  sessionNonce: number;
  refreshSession: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  bootError: string | null;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState<TabId>("student");
  const [studentId, setStudentId] = useState("arjun");
  const [topic, setTopic] = useState("auto");
  const [sessionDate, setSessionDate] = useState(DEMO_START_DATE);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [chipLang, setChipLang] = useState<ChipLang | null>(null);
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [geniffy, setGeniffy] = useState<GeniffyStatus | null>(null);
  const [sessionNonce, setSessionNonce] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);

  const reloadBootstrap = useCallback(async () => {
    try {
      const data = await api<Bootstrap>("/api/bootstrap");
      setBootstrap(data);
      setGeniffy(data.geniffy);
      setBootError(null);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void reloadBootstrap();
  }, [reloadBootstrap]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<AppState>(
    () => ({
      lang,
      setLang,
      t: (key) => translate(lang, key),
      tab,
      setTab,
      studentId,
      setStudentId,
      topic,
      setTopic,
      sessionDate,
      setSessionDate,
      memoryEnabled,
      setMemoryEnabled,
      chipLang,
      setChipLang,
      bootstrap,
      reloadBootstrap,
      geniffy,
      setGeniffy,
      llmMode: bootstrap?.llmMode ?? "adaptive-local",
      sessionNonce,
      refreshSession: () => setSessionNonce((n) => n + 1),
      paletteOpen,
      setPaletteOpen,
      bootError,
    }),
    [lang, tab, studentId, topic, sessionDate, memoryEnabled, chipLang, bootstrap, reloadBootstrap, geniffy, sessionNonce, paletteOpen, bootError]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppStateProvider");
  return v;
}
