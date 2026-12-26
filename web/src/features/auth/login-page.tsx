import { ArrowRight, ChevronDown, GraduationCap, Loader2, LogIn, Search, ShieldCheck, UserCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErrorBanner } from "@/components/bits";
import { BrandLockup } from "@/components/brand";
import { Field, TextInput } from "@/components/field-controls";
import { RouteLink } from "@/components/route-link";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { EXAM_ORDER, examName, subjectName, subjectsOf } from "@/lib/curriculum";
import { errorMessage, resolveStudentInput } from "@/lib/helpers";
import { fill } from "@/lib/humanize";
import type { BootstrapStudent, ExamId, Lang, Role, SubjectId, TeacherProfile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RoleMismatchError, useApp } from "@/state/app-state";

import { LazyMemoryPolyhedron } from "./lazy-polyhedron";
import { LoginShowcase, ShowcaseAnchor } from "./login-showcase";
import { MemoryTraceCard } from "./memory-trace-card";

const EASE = [0.22, 1, 0.36, 1] as const;
/** Featured first (Arjun's demo order), then the rest of that exam's cohort. */
const FEATURED_ORDER = ["arjun", "priya", "rohan", "ananya"];
const FEATURED_COUNT = 4;
const FALLBACK_TEACHERS: TeacherProfile[] = [
  { id: "teacher", name: "Batch Teacher", nameBn: "ব্যাচ শিক্ষক" },
  { id: "anirban", name: "Anirban Sir", nameBn: "অনির্বাণ স্যার" },
  { id: "mousumi", name: "Mousumi Ma'am", nameBn: "মৌসুমী ম্যাম" },
  { id: "subhajit", name: "Subhajit Sir", nameBn: "শুভজিৎ স্যার" },
];

export function LoginPage() {
  const { t, lang, setLang, bootstrap, reloadBootstrap, bootError, signIn, authNotice, clearAuthNotice } = useApp();

  // The login page is English-only (the EN / বাংলা switch lives in the signed-in workspace header),
  // so whatever language a previous session used, the login screen renders in English.
  useEffect(() => {
    if (lang !== "en") setLang("en");
  }, [lang, setLang]);
  // The login page scrolls now, so the workspace must not open part-way down.
  useEffect(() => () => window.scrollTo({ top: 0, behavior: "instant" }), []);
  /** Shared by the trace card and the polyhedron, so both always tell the same step of the story. */
  const [traceStageIndex, setTraceStageIndex] = useState(0);
  const [traceWithMemory, setTraceWithMemory] = useState(true);
  const [role, setRole] = useState<Role>("student");
  const [studentInput, setStudentInput] = useState("");
  const [teacherInput, setTeacherInput] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [showFullRoster, setShowFullRoster] = useState(false);
  const [rosterQuery, setRosterQuery] = useState("");

  const [studentExam, setStudentExam] = useState<ExamId>("madhyamik");
  const [teacherExam, setTeacherExam] = useState<ExamId | null>(null);
  const [teacherSubject, setTeacherSubject] = useState<SubjectId | null>(null);

  const students = bootstrap?.students ?? [];
  const teachers = bootstrap?.teachers?.length ? bootstrap.teachers : FALLBACK_TEACHERS;
  const bn = lang === "bn";

  /** Every student of the chosen exam, featured demo profiles first. */
  const examStudents = useMemo(() => {
    const rank = (id: string) => {
      const i = FEATURED_ORDER.indexOf(id);
      return i === -1 ? FEATURED_ORDER.length : i;
    };
    return students
      .filter((s) => s.examId === studentExam)
      .map((s, i) => ({ s, i }))
      .sort((a, b) => rank(a.s.id) - rank(b.s.id) || a.i - b.i)
      .map(({ s }) => s);
  }, [students, studentExam]);

  const featuredStudents = examStudents.slice(0, FEATURED_COUNT);

  const filteredRoster = useMemo(() => {
    const q = rosterQuery.trim().toLowerCase();
    if (!q) return examStudents;
    return examStudents.filter((s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q));
  }, [examStudents, rosterQuery]);

  const teacherSubjects = subjectsOf(bootstrap, teacherExam);
  // any teacher can open any class, so the tiles describe the exam picked above, from real counts
  const teacherCohort = students.filter((s) => s.examId === teacherExam);
  const teacherState = teacherExam
    ? fill(t("tileTeacherExam"), {
        exam: examName(bootstrap, teacherExam, lang),
        n: teacherCohort.length,
        stuck: teacherCohort.filter((s) => s.activeMisconceptions > 0).length,
      })
    : t("tileTeacherAny");

  const busy = pendingId !== null;

  const switchRole = (next: Role) => {
    if (busy) return;
    setRole(next);
    setFieldError(null);
    setServerError(null);
    clearAuthNotice();
  };

  const executeLogin = async (targetUserId: string, expectedRole: Role) => {
    // Teacher guard: one exam AND one subject must be chosen before any sign-in attempt.
    if (expectedRole === "teacher" && (!teacherExam || !teacherSubject)) {
      setFieldError(!teacherExam ? t("errExamRequired") : t("errSubjectRequired"));
      return;
    }
    setPendingId(targetUserId);
    setFieldError(null);
    setServerError(null);
    clearAuthNotice();
    try {
      const me = await signIn(
        targetUserId,
        expectedRole,
        expectedRole === "teacher" ? { exam: teacherExam!, subject: teacherSubject! } : { exam: studentExam }
      );
      const scope = [me.examLabel, me.subjectLabel].filter(Boolean).join(" · ");
      toast.success(
        me.role === "teacher"
          ? bn
            ? `শিক্ষক ভিউ চালু · ${scope}`
            : `Signed in to Teacher View · ${scope}`
          : bn
            ? `স্বাগতম, ${me.displayName}`
            : `Signed in as ${me.displayName}${scope ? ` · ${scope}` : ""}`
      );
    } catch (err) {
      if (err instanceof RoleMismatchError) {
        setFieldError(expectedRole === "student" ? t("errTeacherInStudent") : t("errStudentInTeacher"));
      } else if (err instanceof ApiError && err.status === 401) {
        setFieldError(expectedRole === "student" ? t("errUnknownStudent") : t("errUnknownTeacher"));
      } else if (err instanceof ApiError && (err.status === 400 || err.status === 403)) {
        // e.g. 403 forbidden_exam_scope: "Subham Das is enrolled in NEET, not Madhyamik."
        setFieldError(err.message);
      } else {
        setServerError(errorMessage(err));
      }
    } finally {
      setPendingId(null);
    }
  };

  const chooseStudentExam = (exam: ExamId) => {
    if (busy) return;
    setStudentExam(exam);
    setShowFullRoster(false);
    setRosterQuery("");
    setFieldError(null);
  };

  const chooseTeacherExam = (exam: ExamId) => {
    if (busy) return;
    setTeacherExam(exam);
    setTeacherSubject(null); // a subject of the previous exam can never be submitted
    setFieldError(null);
  };

  const handleStudentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = studentInput.trim();
    if (!trimmed) {
      setFieldError(t("errEmptyStudent"));
      return;
    }
    const resolved = resolveStudentInput(trimmed, students);
    if (resolved === "teacher") {
      setFieldError(t("errTeacherInStudent"));
      return;
    }
    void executeLogin(resolved, "student");
  };

  const handleTeacherSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = teacherInput.trim().toLowerCase();
    if (!trimmed) {
      setFieldError(t("errEmptyTeacher"));
      return;
    }
    if (students.some((s) => s.id === trimmed || s.name.toLowerCase() === trimmed)) {
      setFieldError(t("errStudentInTeacher"));
      return;
    }
    const byName = teachers.find((tp) => tp.name.toLowerCase() === trimmed);
    void executeLogin(byName?.id ?? trimmed, "teacher");
  };

  /** From the bottom of the page back to the sign-in card, ready to type or pick a profile. */
  const returnToSignIn = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      window.scrollTo({ top: 0 });
      document.getElementById(role === "student" ? "student-id-input" : "teacher-id-input")?.focus({ preventScroll: true });
    } else {
      // stacked layout: the card sits under the hero, and focusing the field would open the phone keyboard over the profiles
      const card = document.querySelector('[aria-label="Workspace sign in"]');
      if (!card) return;
      window.scrollTo({ top: window.scrollY + card.getBoundingClientRect().top - 16 });
      card.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
    }
  };

  return (
    <div className="login-slate-theme relative bg-background text-foreground">
      {/* The hero fills one screen; the showcase starts below it */}
      <div className="relative flex min-h-dvh flex-col">
      <div aria-hidden="true" className="math-dot-grid pointer-events-none absolute inset-0 z-0" />
      {/* Single Slim Top Bar (h-14) */}
      <header className="relative z-10 shrink-0 border-b border-border bg-background/92 backdrop-blur-[6px]">
        <div className="mx-auto flex h-14 w-full max-w-[1680px] px-4 sm:px-8 lg:px-12 items-center justify-between gap-3">
          <BrandLockup size="lg" />
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <ProcessStrip />
            <Button asChild variant="outline" className="min-h-9 border-primary/45 px-3.5 text-[0.84rem] text-primary hover:border-primary active:scale-100">
              <RouteLink href="/login" data-testid="nav-sign-in">
                <LogIn className="size-4" aria-hidden="true" />
                {t("navSignIn")}
              </RouteLink>
            </Button>
          </div>
        </div>
      </header>

      {/* 12-Column Asymmetric Bento Editorial Stage inside 100dvh */}
      <main
        id="main-content"
        className="relative z-10 mx-auto grid w-full max-w-[1680px] px-4 sm:px-8 lg:px-12 flex-1 grid-cols-1 content-center items-center gap-6 py-6 sm:py-7 lg:grid-cols-12 lg:gap-8 lg:py-3 xl:gap-12 2xl:gap-16"
      >
        {/* Left column: headline beside the 3D memory solid, then the navy Memory Trace card */}
        <div className="flex min-w-0 flex-col justify-center gap-5 lg:col-span-7 2xl:col-span-8 2xl:gap-8">
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto] xl:gap-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="min-w-0"
            >
              <h1 className="font-editorial text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.025em] text-foreground sm:text-[2.3rem] lg:text-[1.9rem] xl:text-[2.6rem] 2xl:text-[3.5rem]">
                {bn ? (
                  t("loginHeadline")
                ) : (
                  <>
                    Every mistake tells a story.{" "}
                    <em className="italic text-primary">Your tutor reads it before you solve.</em>
                  </>
                )}
              </h1>
              <p className="mt-3.5 max-w-[35rem] text-[0.86rem] leading-relaxed text-ink-2 sm:text-[0.92rem] xl:text-base 2xl:text-[1.12rem]">
                {t("loginLead")}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.34, delay: 0.05, ease: EASE }}
              className="flex items-center justify-center"
            >
              <LazyMemoryPolyhedron
                lang={lang}
                activeStageIndex={traceStageIndex}
                withMemory={traceWithMemory}
                onStageSelect={setTraceStageIndex}
              />
            </motion.div>
          </div>

          <div className="min-w-0">
            <MemoryTraceCard
              lang={lang}
              activeIndex={traceStageIndex}
              onStageChange={setTraceStageIndex}
              withMemory={traceWithMemory}
              onMemoryChange={setTraceWithMemory}
            />
            <div
              data-testid="trace-caption"
              className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-[0.72rem] leading-snug text-muted-foreground xl:flex-nowrap xl:whitespace-nowrap"
            >
              <p className="min-w-0">
                <span aria-hidden="true" className="mr-2 inline-block size-1.5 rounded-full bg-emerald align-middle" />
                <span className="font-semibold text-ink-2">{t("traceCaptionLead")}</span> ·{" "}
                {/* the profiles sit beside the card on desktop and under it on smaller screens */}
                <span className="hidden lg:inline">{t("traceCaptionRight")}</span>
                <span className="lg:hidden">{t("traceCaptionBelow")}</span>
              </p>
              <span className="shrink-0 font-mono text-[0.68rem] font-semibold text-primary">{t("traceCaptionTag")}</span>
            </div>
          </div>
        </div>

        {/* Right Access Column (Cols 8-12): Architectural White Entry Card + 2x2 Student Grid + Bottom Status Strip */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.1, ease: EASE }}
          aria-label="Workspace sign in"
          className="flex flex-col justify-between rounded-[16px] border border-border border-t-2 border-t-primary bg-white p-5 shadow-[0_18px_40px_-14px_rgba(18,26,43,0.22)] lg:col-span-5 xl:p-7 2xl:col-span-4 2xl:p-9"
        >
          <div>
            {/* Role Tab Switcher */}
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div
                className="grid w-full grid-cols-2 gap-1 rounded-[9px] border border-border bg-paper-2 p-0.5"
                role="tablist"
                aria-label="Choose workspace role"
              >
                {(
                  [
                    { id: "student", title: t("roleStudentTitle"), icon: GraduationCap },
                    { id: "teacher", title: t("roleTeacherTitle"), icon: ShieldCheck },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = role === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchRole(item.id)}
                      disabled={busy}
                      className={cn(
                        "relative flex min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[7px] px-2.5 py-1 text-xs font-bold transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring",
                        active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="login-role-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 33 }}
                          className="absolute inset-0 rounded-[7px] bg-white shadow-[0_1px_2px_rgb(18_26_43/0.08)]"
                        />
                      )}
                      <Icon className={cn("relative z-10 size-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
                      <span className="relative z-10 truncate">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {authNotice && <ErrorBanner message={authNotice} className="mt-3" />}
            {bootError && (
              <ErrorBanner message={`API unreachable: ${bootError}`} onRetry={() => void reloadBootstrap()} retryLabel={t("retryBtn")} className="mt-3" />
            )}
            {serverError && <ErrorBanner message={serverError} className="mt-3" />}

            {role === "student" ? (
              <motion.div
                key="student-entry"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: EASE }}
                className="mt-3.5"
              >
                <StepLabel>{t("studentStep1")}</StepLabel>
                <ExamPills value={studentExam} onChange={chooseStudentExam} disabled={busy} lang={lang} name="student-exam" />

                <StepLabel className="mt-3">{t("studentStep2")}</StepLabel>
                <form onSubmit={handleStudentSubmit} noValidate className="flex flex-col gap-2">
                  <Field id="student-id-input" label={t("studentIdLabel")} error={fieldError}>
                    <TextInput
                      id="student-id-input"
                      errorId="student-id-input-error"
                      hasError={Boolean(fieldError)}
                      className="h-9.5 bg-background"
                      value={studentInput}
                      onChange={(e) => {
                        setStudentInput(e.target.value);
                        if (fieldError) setFieldError(null);
                      }}
                      placeholder={t("studentIdPlaceholder")}
                      autoComplete="username"
                      disabled={busy}
                    />
                  </Field>
                  <Button type="submit" className="h-9.5 w-full active:scale-100" disabled={busy}>
                    {pendingId && pendingId === resolveStudentInput(studentInput, students) ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        {t("signingInBtn")}
                      </>
                    ) : (
                      <>
                        {t("studentSignInBtn")}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>
                </form>

                {/* Compact 2x2 Grid of Clickable Demo Student Tiles */}
                <div className="mt-3.5 border-t border-border pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink-2">
                      {t("quickProfilesTitle")} · {examName(bootstrap, studentExam, lang)}
                    </span>
                    {examStudents.length > featuredStudents.length && (
                      <button
                        type="button"
                        onClick={() => setShowFullRoster((v) => !v)}
                        aria-expanded={showFullRoster}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <ChevronDown className={cn("size-3.5 transition-transform duration-150", showFullRoster && "rotate-180")} aria-hidden="true" />
                        {showFullRoster ? t("hideRosterToggle") : `${t("allRosterToggle")} (${examStudents.length})`}
                      </button>
                    )}
                  </div>

                  {featuredStudents.length === 0 && <p className="mt-2 text-xs text-muted-foreground">{t("noStudentsForExam")}</p>}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {featuredStudents.map((s) => (
                      <StudentChip
                        key={s.id}
                        student={s}
                        loading={pendingId === s.id}
                        disabled={busy}
                        onSelect={() => void executeLogin(s.id, "student")}
                      />
                    ))}
                  </div>

                  <AnimatePresence initial={false}>
                    {showFullRoster && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2.5 rounded-[10px] border border-border bg-paper-2 p-2.5">
                          <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                            <input
                              type="search"
                              value={rosterQuery}
                              onChange={(e) => setRosterQuery(e.target.value)}
                              placeholder={t("searchCohortPlaceholder")}
                              aria-label={t("searchCohortPlaceholder")}
                              className="h-8 w-full rounded-[8px] border border-border bg-white pr-3 pl-8 text-xs font-medium outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                            />
                          </div>
                          <div className="mt-2 grid max-h-28 grid-cols-1 gap-1.5 overflow-auto pr-0.5 sm:grid-cols-2">
                            {filteredRoster.length === 0 && (
                              <p className="col-span-full py-2 text-center text-xs text-muted-foreground">No matching students.</p>
                            )}
                            {filteredRoster.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                disabled={busy}
                                onClick={() => void executeLogin(s.id, "student")}
                                className="flex min-h-8 cursor-pointer items-center justify-between gap-2 rounded-[8px] border border-border bg-white px-2.5 py-1 text-left transition-colors hover:border-ink-2 active:bg-paper-2/70 disabled:opacity-50"
                              >
                                <span className="truncate text-xs font-semibold text-foreground">{s.name}</span>
                                {pendingId === s.id ? (
                                  <Loader2 className="size-3 shrink-0 animate-spin text-primary" aria-hidden="true" />
                                ) : (
                                  <span className="tnum font-mono text-[0.68rem] font-semibold text-terra">
                                    {s.activeMisconceptions} active
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="teacher-entry"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: EASE }}
                className="mt-3.5"
              >
                <StepLabel>{t("teacherStep1")}</StepLabel>
                <ExamPills value={teacherExam} onChange={chooseTeacherExam} disabled={busy} lang={lang} name="teacher-exam" />

                <StepLabel className="mt-3">{t("teacherStep2")}</StepLabel>
                {teacherExam ? (
                  <div role="radiogroup" aria-label={t("subjectLabel")} className="flex flex-wrap gap-1.5">
                    {teacherSubjects.map((sid) => {
                      const on = teacherSubject === sid;
                      return (
                        <button
                          key={sid}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          disabled={busy}
                          onClick={() => {
                            setTeacherSubject(sid);
                            setFieldError(null);
                          }}
                          className={cn(
                            "min-h-8 cursor-pointer rounded-[7px] border px-2.5 py-1 text-xs font-semibold transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
                            on ? "border-primary bg-primary text-white" : "border-border bg-background text-ink-2 hover:border-line-2 hover:bg-white"
                          )}
                        >
                          {subjectName(bootstrap, sid, lang)}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">{t("errExamRequired")}</p>
                )}

                <StepLabel className="mt-3">{t("teacherStep3")}</StepLabel>
                <form onSubmit={handleTeacherSubmit} noValidate className="flex flex-col gap-2">
                  <Field id="teacher-id-input" label={t("teacherIdLabel")} error={fieldError}>
                    <TextInput
                      id="teacher-id-input"
                      errorId="teacher-id-input-error"
                      hasError={Boolean(fieldError)}
                      className="h-9.5 bg-background"
                      value={teacherInput}
                      onChange={(e) => {
                        setTeacherInput(e.target.value);
                        if (fieldError) setFieldError(null);
                      }}
                      placeholder={t("teacherIdPlaceholder")}
                      autoComplete="username"
                      disabled={busy}
                    />
                  </Field>
                  <Button type="submit" className="h-9.5 w-full active:scale-100" disabled={busy}>
                    {pendingId === teacherInput.trim().toLowerCase() && teacherInput.trim() ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        {t("signingInBtn")}
                      </>
                    ) : (
                      <>
                        {t("teacherSignInBtn")}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>
                </form>

                <div className="mt-3.5 border-t border-border pt-3">
                  <span className="text-xs font-bold text-ink-2">{t("teacherProfilesTitle")}</span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {teachers.map((tp) => (
                        // never moves on hover or press: a button that shifts under the cursor loses the click
                        <button
                          key={tp.id}
                          type="button"
                          disabled={busy}
                          onClick={() => void executeLogin(tp.id, "teacher")}
                          className="flex h-[52px] w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] border border-l-[2.5px] border-border border-l-primary/40 bg-paper px-3 text-left transition-[border-color,background-color,box-shadow] duration-200 hover:border-l-primary hover:bg-white hover:shadow-[0_6px_16px_-8px_rgba(18,26,43,0.14)] active:bg-paper-2/70 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-60"
                        >
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              <UserCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                              <span className="truncate text-xs font-bold text-foreground">{bn ? tp.nameBn : tp.name}</span>
                            </span>
                            <span data-testid="tile-state" className="tnum mt-0.5 block text-[0.68rem] leading-tight font-medium text-muted-foreground">
                              {teacherState}
                            </span>
                          </span>
                          {pendingId === tp.id && <Loader2 className="size-3 shrink-0 animate-spin text-primary" aria-hidden="true" />}
                        </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Clean Bottom Status Strip */}
          <footer className="tnum mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 font-mono text-[0.7rem] text-muted-foreground">
            <span>{students.length || 15} Students</span>
            <span aria-hidden="true">·</span>
            <span>4 Exams</span>
            <span aria-hidden="true">·</span>
            <span>3 Languages</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-emerald">2/2 Mastery Rule</span>
          </footer>
        </motion.section>
      </main>

      <div className="relative z-10 flex shrink-0 justify-center pb-3 lg:pb-2">
        <ShowcaseAnchor />
      </div>
      </div>

      <LoginShowcase onChooseProfile={returnToSignIn} />
    </div>
  );
}

const PROCESS_STEPS = [
  { n: "01", key: "loginStepSave", tone: "text-primary" },
  { n: "02", key: "loginStepRecall", tone: "text-terra" },
  { n: "03", key: "loginStepRetire", tone: "text-emerald" },
] as const;

/** The whole loop in one quiet line: save, recall, retire. Desktop header only. */
function ProcessStrip() {
  const { t } = useApp();
  return (
    <ol
      aria-label={t("loginStepsLabel")}
      data-testid="process-strip"
      className="hidden items-center gap-2.5 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-medium whitespace-nowrap text-ink-2 lg:flex"
    >
      {PROCESS_STEPS.map((step, i) => (
        <li key={step.n} className="flex items-center gap-2.5">
          {i > 0 && <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
          <span className="flex items-baseline gap-1.5">
            <span className={cn("tnum font-mono text-[0.7rem] font-bold", step.tone)}>{step.n}</span>
            {t(step.key)}
          </span>
        </li>
      ))}
    </ol>
  );
}

function StepLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("mb-1.5 text-[0.72rem] font-bold tracking-[0.01em] text-ink-2", className)}>{children}</p>;
}

/** Single-select exam pills (Madhyamik · HS Science · WBJEE · NEET). */
export function ExamPills({
  value,
  onChange,
  disabled,
  lang,
  name,
}: {
  value: ExamId | null;
  onChange: (e: ExamId) => void;
  disabled: boolean;
  lang: Lang;
  name: string;
}) {
  const { bootstrap, t } = useApp();
  return (
    <div role="radiogroup" aria-label={t("examLabel")} data-group={name} className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
      {EXAM_ORDER.map((id) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(id)}
            className={cn(
              "min-h-8 cursor-pointer truncate rounded-[7px] border px-2 py-1 text-xs font-bold transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
              on ? "border-primary bg-cobalt-tint text-primary" : "border-border bg-background text-ink-2 hover:border-line-2 hover:bg-white"
            )}
          >
            {examName(bootstrap, id, lang) || id}
          </button>
        );
      })}
    </div>
  );
}

function StudentChip({
  student,
  loading,
  disabled,
  onSelect,
}: {
  student: BootstrapStudent;
  loading: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const { t } = useApp();
  const firstName = student.name.split(" ")[0] ?? student.name;
  const isFresh = student.attemptCount === 0;
  const traps = student.activeMisconceptions;
  /** What this profile shows, from the live counts in /api/bootstrap. */
  const state = isFresh
    ? t("tileFresh")
    : traps === 0
      ? fill(t("tileClear"), { n: student.attemptCount })
      : fill(t(traps === 1 ? "tileTrapOne" : "tileTraps"), { n: traps, note: t(student.language === "bn" ? "tileBengali" : "tileRecall") });

  return (
      // never moves on hover or press: a button that shifts under the cursor loses the click
      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        className={cn(
          "flex h-[52px] w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] border border-l-[2.5px] px-3 text-left transition-[border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_6px_16px_-8px_rgba(18,26,43,0.14)] active:bg-paper-2/70 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-60",
          isFresh
            ? "border-teal-line border-l-primary bg-cobalt-tint/55 hover:border-primary"
            : "border-border border-l-primary/40 bg-paper hover:border-line-2 hover:border-l-primary hover:bg-white"
        )}
      >
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn("size-1.5 shrink-0 rounded-full", isFresh ? "bg-primary" : traps > 0 ? "bg-amber-fill" : "bg-emerald")}
            />
            <span className="truncate text-xs font-bold text-foreground">{firstName}</span>
          </span>
          <span
            data-testid="tile-state"
            className={cn("tnum mt-0.5 block text-[0.68rem] leading-tight font-medium", isFresh ? "text-primary" : traps > 0 ? "text-terra" : "text-emerald")}
          >
            {state}
          </span>
        </span>
        {loading && <Loader2 className="size-3 shrink-0 animate-spin text-primary" aria-hidden="true" />}
      </button>
  );
}
