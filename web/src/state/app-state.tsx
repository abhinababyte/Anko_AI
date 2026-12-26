import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, fetchMe, loginUser, logoutUser, setUnauthorizedHandler, type LoginScope } from "@/lib/api";
import { stopSpeaking } from "@/lib/helpers";
import { translate, type I18nKey } from "@/lib/i18n";
import type { Bootstrap, ChipLang, GeniffyStatus, Lang, LlmMode, Me, Role, SubjectId } from "@/lib/types";

export interface StudentStepperBridge {
  steps: {
    save: "done" | "active" | "";
    return: "done" | "active" | "";
    retrieve: "done" | "active" | "";
    master: "done" | "active" | "";
  };
  isArjun: boolean;
  trapHint?: string;
  busy: boolean;
  onFillWrong: () => void;
  onAdvance: () => void;
  onRecall: () => void;
  onFillRight: () => void;
  onReset: () => void;
}

export class RoleMismatchError extends Error {
  constructor(
    readonly actualRole: Role,
    readonly expectedRole: Role
  ) {
    super(`Signed-in role (${actualRole}) does not match ${expectedRole}`);
  }
}

/** Demo defaults kept identical to the cohort seed reference window. */
export const DEMO_START_DATE = "2026-12-10";

/**
 * Arjun runs the scripted demo from DEMO_START_DATE. Every other (seeded) student opens on
 * today's IST date, so their past mistakes are in the past ("3 days ago", not "today").
 */
export function initialSessionDate(userId: string | null | undefined): string {
  if (!userId || userId === "arjun") return DEMO_START_DATE;
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: I18nKey) => string;

  // Auth & Role isolation
  user: Me | null;
  authLoading: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  /** `scope` = { exam } for a student, { exam, subject } for a teacher (bound into the signed cookie). */
  signIn: (userId: string, expectedRole?: Role, scope?: LoginScope) => Promise<Me>;
  signOut: () => Promise<void>;

  // Bootstrap & Environment status
  bootstrap: Bootstrap | null;
  reloadBootstrap: () => Promise<void>;
  geniffy: GeniffyStatus | null;
  setGeniffy: (g: GeniffyStatus) => void;
  llmMode: LlmMode;
  bootError: string | null;

  // Student session controls
  /** Legacy topic hint (Arjun's demo uses "Fractions"); only sent while chapterId is "auto". */
  topic: string;
  setTopic: (t: string) => void;
  /** Subject of the student's exam; null until the first session resolves the server default. */
  subjectId: SubjectId | null;
  setSubjectId: (s: SubjectId | null) => void;
  /** "auto" = target the subject's top active mistake, else a chapter id. */
  chapterId: string;
  setChapterId: (c: string) => void;
  sessionDate: string;
  setSessionDate: (d: string) => void;
  memoryEnabled: boolean;
  setMemoryEnabled: (on: boolean) => void;
  chipLang: ChipLang | null;
  setChipLang: (l: ChipLang | null) => void;
  sessionNonce: number;
  refreshSession: () => void;
  memoryVaultOpen: boolean;
  setMemoryVaultOpen: (open: boolean) => void;
  demoTourOpen: boolean;
  setDemoTourOpen: (open: boolean) => void;

  // Teacher view coordination (used by command palette as well)
  teacherFilter: string;
  setTeacherFilter: (f: string) => void;
  teacherDrillId: string | null;
  setTeacherDrillId: (id: string | null) => void;
  /** "all" = whole locked subject, else a chapter id of it. */
  teacherChapterId: string;
  setTeacherChapterId: (c: string) => void;

  // Compact header demo stepper bridge for Student workspace
  studentStepper: StudentStepperBridge | null;
  setStudentStepper: (stepper: StudentStepperBridge | null) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [user, setUser] = useState<Me | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [geniffy, setGeniffy] = useState<GeniffyStatus | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  const [topic, setTopic] = useState("auto");
  const [subjectId, setSubjectId] = useState<SubjectId | null>(null);
  const [chapterId, setChapterId] = useState("auto");
  const [teacherChapterId, setTeacherChapterId] = useState("all");
  const [sessionDate, setSessionDate] = useState(DEMO_START_DATE);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [chipLang, setChipLang] = useState<ChipLang | null>(null);
  const [sessionNonce, setSessionNonce] = useState(0);
  const [memoryVaultOpen, setMemoryVaultOpen] = useState(false);
  const [demoTourOpen, setDemoTourOpen] = useState(false);

  const [teacherFilter, setTeacherFilter] = useState("all");
  const [teacherDrillId, setTeacherDrillId] = useState<string | null>(null);
  const [studentStepper, setStudentStepper] = useState<StudentStepperBridge | null>(null);

  const resetWorkspaceState = useCallback(() => {
    stopSpeaking();
    setTopic("auto");
    setSubjectId(null);
    setChapterId("auto");
    setTeacherChapterId("all");
    setSessionDate(DEMO_START_DATE);
    setMemoryEnabled(true);
    setChipLang(null);
    setMemoryVaultOpen(false);
    setDemoTourOpen(false);
    setTeacherFilter("all");
    setTeacherDrillId(null);
    setStudentStepper(null);
  }, []);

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
    const controller = new AbortController();
    let active = true;

    async function init() {
      try {
        const [meResult] = await Promise.allSettled([fetchMe(controller.signal), reloadBootstrap()]);
        if (!active) return;
        if (meResult.status === "fulfilled") {
          setUser(meResult.value);
          setSessionDate(initialSessionDate(meResult.value?.userId));
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void init();
    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadBootstrap]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      resetWorkspaceState();
      setLang("en"); // the login page is English-only
      setAuthNotice(translate("en", "sessionExpiredNotice"));
    });
    return () => setUnauthorizedHandler(null);
  }, [resetWorkspaceState]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const signIn = useCallback(
    async (userId: string, expectedRole?: Role, scope?: LoginScope) => {
      const me = await loginUser(userId, scope);
      if (expectedRole && me.role !== expectedRole) {
        await logoutUser().catch(() => {});
        throw new RoleMismatchError(me.role, expectedRole);
      }
      resetWorkspaceState();
      setSessionDate(initialSessionDate(me.userId));
      setAuthNotice(null);
      setUser(me);
      return me;
    },
    [resetWorkspaceState]
  );

  const signOut = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Clear local session state even if network is flaky
    }
    setUser(null);
    resetWorkspaceState();
    setLang("en"); // a Bengali workspace always signs out to the English login page
    setAuthNotice(null);
  }, [resetWorkspaceState]);

  const t = useCallback((key: I18nKey) => translate(lang, key), [lang]);
  const refreshSession = useCallback(() => setSessionNonce((n) => n + 1), []);
  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  const value = useMemo<AppState>(
    () => ({
      lang,
      setLang,
      t,
      user,
      authLoading,
      authNotice,
      clearAuthNotice,
      signIn,
      signOut,
      bootstrap,
      reloadBootstrap,
      geniffy,
      setGeniffy,
      llmMode: bootstrap?.llmMode ?? "adaptive-local",
      bootError,
      topic,
      setTopic,
      subjectId,
      setSubjectId,
      chapterId,
      setChapterId,
      sessionDate,
      setSessionDate,
      memoryEnabled,
      setMemoryEnabled,
      chipLang,
      setChipLang,
      sessionNonce,
      refreshSession,
      memoryVaultOpen,
      setMemoryVaultOpen,
      demoTourOpen,
      setDemoTourOpen,
      teacherFilter,
      setTeacherFilter,
      teacherDrillId,
      setTeacherDrillId,
      teacherChapterId,
      setTeacherChapterId,
      studentStepper,
      setStudentStepper,
    }),
    [
      lang,
      t,
      user,
      authLoading,
      authNotice,
      clearAuthNotice,
      signIn,
      signOut,
      bootstrap,
      reloadBootstrap,
      geniffy,
      bootError,
      topic,
      subjectId,
      chapterId,
      sessionDate,
      memoryEnabled,
      chipLang,
      sessionNonce,
      refreshSession,
      memoryVaultOpen,
      demoTourOpen,
      teacherFilter,
      teacherDrillId,
      teacherChapterId,
      studentStepper,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppStateProvider");
  return v;
}
