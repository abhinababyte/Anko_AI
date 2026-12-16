import { ArrowRight, ChevronDown, GraduationCap, Loader2, Search, ShieldCheck, UserCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErrorBanner } from "@/components/bits";
import { AppFooter, BrandLockup } from "@/components/brand";
import { Field, TextInput } from "@/components/field-controls";
import { Segmented } from "@/components/segmented";
import { TiltCard } from "@/components/tilt-card";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { errorMessage, resolveStudentInput } from "@/lib/helpers";
import type { BootstrapStudent, Lang, Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RoleMismatchError, useApp } from "@/state/app-state";
import { LazyMemoryPolyhedron } from "./lazy-polyhedron";
import { MemoryTraceCard } from "./memory-trace-card";

const EASE = [0.22, 1, 0.36, 1] as const;
const FEATURED_ORDER = ["arjun", "priya", "rohan", "ananya"] as const;

export function LoginPage() {
  const { t, lang, setLang, bootstrap, reloadBootstrap, bootError, signIn, authNotice, clearAuthNotice } = useApp();
  const [role, setRole] = useState<Role>("student");
  const [studentInput, setStudentInput] = useState("");
  const [teacherInput, setTeacherInput] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [showFullRoster, setShowFullRoster] = useState(false);
  const [rosterQuery, setRosterQuery] = useState("");
  const [traceStageIndex, setTraceStageIndex] = useState(0);

  const students = bootstrap?.students ?? [];
  const bn = lang === "bn";

  const featuredStudents = useMemo(() => {
    const byId = new Map(students.map((s) => [s.id, s]));
    return FEATURED_ORDER.map((id) => byId.get(id)).filter((s): s is BootstrapStudent => Boolean(s));
  }, [students]);

  const filteredRoster = useMemo(() => {
    const q = rosterQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.exam.toLowerCase().includes(q)
    );
  }, [students, rosterQuery]);

  const busy = pendingId !== null;

  const switchRole = (next: Role) => {
    if (busy) return;
    setRole(next);
    setFieldError(null);
    setServerError(null);
    clearAuthNotice();
  };

  const executeLogin = async (targetUserId: string, expectedRole: Role) => {
    setPendingId(targetUserId);
    setFieldError(null);
    setServerError(null);
    clearAuthNotice();
    try {
      const me = await signIn(targetUserId, expectedRole);
      toast.success(
        me.role === "teacher"
          ? bn
            ? "শিক্ষক ড্যাশবোর্ড চালু হয়েছে"
            : "Signed in to Teacher Batch View"
          : bn
            ? `স্বাগতম, ${me.displayName}`
            : `Signed in as ${me.displayName}`
      );
    } catch (err) {
      if (err instanceof RoleMismatchError) {
        setFieldError(expectedRole === "student" ? t("errTeacherInStudent") : t("errStudentInTeacher"));
      } else if (err instanceof ApiError && err.status === 401) {
        setFieldError(expectedRole === "student" ? t("errUnknownStudent") : t("errUnknownTeacher"));
      } else {
        setServerError(errorMessage(err));
      }
    } finally {
      setPendingId(null);
    }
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
    void executeLogin(trimmed, "teacher");
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground">
      {/* Faint radial-faded 24px Swiss math-notebook dot grid */}
      <div aria-hidden="true" className="math-dot-grid pointer-events-none fixed inset-0 z-0" />

      {/* Single Slim Top Bar (h-14) */}
      <header className="relative z-10 shrink-0 border-b border-border bg-background/95">
        <div className="mx-auto flex h-14 w-full max-w-[1680px] px-4 sm:px-8 lg:px-12 items-center justify-between gap-3">
          <BrandLockup />

          <div className="flex items-center gap-2">
            <Segmented<Lang>
              size="sm"
              label="Language"
              value={lang}
              onChange={setLang}
              options={[
                { value: "en", label: "EN" },
                { value: "bn", label: "বাংলা", lang: "bn" },
              ]}
            />
          </div>
        </div>
      </header>

      {/* 12-Column Asymmetric Bento Editorial Stage inside 100dvh */}
      <main
        id="main-content"
        className="relative z-10 mx-auto grid w-full max-w-[1680px] px-4 sm:px-8 lg:px-12 flex-1 grid-cols-1 content-center items-center gap-6 py-6 sm:py-8 lg:grid-cols-12 lg:gap-8 lg:py-10 xl:gap-12 2xl:gap-16"
      >
        {/* Left Hero Column (Cols 1-7): Oversized Fraunces + 3D Memory Polyhedron + Dark-Charcoal Memory Trace Card */}
        <div className="flex flex-col justify-center gap-4 lg:col-span-7 xl:gap-6 2xl:col-span-8">
          <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1.35fr)_minmax(200px,0.85fr)] 2xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.85fr)]">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="min-w-0"
            >
              <h1 className="font-editorial mt-1.5 text-[1.75rem] leading-[1.08] font-semibold tracking-[-0.03em] text-foreground sm:text-[2.15rem] xl:text-[2.7rem] 2xl:text-[3.6rem]">
                {bn ? (
                  t("loginHeadline")
                ) : (
                  <>
                    Mistakes leave a trail. Your tutor{" "}
                    <em className="italic text-[#0D6E6E]">reads it before you solve.</em>
                  </>
                )}
              </h1>
              <p className="mt-2.5 max-w-[56ch] text-[0.86rem] leading-relaxed text-ink-2 sm:text-[0.92rem] xl:text-base 2xl:text-[1.12rem]">
                {t("loginLead")}
              </p>
            </motion.div>

            {/* Interactive 3D Rotating Memory Polyhedron (zero boxy borders) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.34, delay: 0.05, ease: EASE }}
              className="flex items-center justify-center"
            >
              <LazyMemoryPolyhedron lang={lang} activeStageIndex={traceStageIndex} />
            </motion.div>
          </div>

          {/* Sleek Dark-Charcoal Live Memory Trace Showcase Card */}
          <MemoryTraceCard lang={lang} activeIndex={traceStageIndex} onStageChange={setTraceStageIndex} />
        </div>

        {/* Right Access Column (Cols 8-12): Architectural White Entry Card + 2x2 Student Grid + Bottom Status Strip */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.1, ease: EASE }}
          aria-label="Workspace sign in"
          className="flex flex-col justify-between rounded-[16px] border border-border border-t-2 border-t-[#0D6E6E] bg-white p-5 shadow-[0_14px_34px_-10px_rgba(20,23,26,0.08)] lg:col-span-5 xl:p-7 2xl:col-span-4 2xl:p-9"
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
                        "relative flex min-h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[7px] px-2.5 py-1 text-xs font-bold transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-primary",
                        active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="login-role-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 33 }}
                          className="absolute inset-0 rounded-[7px] bg-white shadow-[0_1px_2px_rgb(20_23_26/0.08)]"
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
                  <Button type="submit" className="h-9.5 w-full" disabled={busy}>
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
                    <span className="text-xs font-bold text-ink-2">{t("quickProfilesTitle")}</span>
                    {students.length > featuredStudents.length && (
                      <button
                        type="button"
                        onClick={() => setShowFullRoster((v) => !v)}
                        aria-expanded={showFullRoster}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <ChevronDown className={cn("size-3.5 transition-transform duration-150", showFullRoster && "rotate-180")} aria-hidden="true" />
                        {showFullRoster ? t("hideRosterToggle") : t("allRosterToggle")}
                      </button>
                    )}
                  </div>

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
                              className="h-8 w-full rounded-[8px] border border-border bg-white pr-3 pl-8 text-xs font-medium outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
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
                                className="flex min-h-8 cursor-pointer items-center justify-between gap-2 rounded-[8px] border border-border bg-white px-2.5 py-1 text-left transition-colors hover:border-ink-2 active:scale-[0.98] disabled:opacity-50"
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
                  <Button type="submit" className="h-9.5 w-full" disabled={busy}>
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

                <div className="mt-3.5 space-y-2.5 border-t border-border pt-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Inspect cohort misconceptions, trigger remedial overrides, and print bilingual worksheets.
                  </p>
                  <TiltCard maxTilt={2} scale={1.005} disabled={busy} className="rounded-[8px]">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 w-full bg-paper px-3.5"
                      disabled={busy}
                      onClick={() => void executeLogin("teacher", "teacher")}
                    >
                      <UserCheck className="size-3.5 text-primary" aria-hidden="true" />
                      {t("teacherQuickFillBtn")}
                      {pendingId === "teacher" && <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />}
                    </Button>
                  </TiltCard>
                </div>
              </motion.div>
            )}
          </div>

          {/* Clean Bottom Status Strip */}
          <footer className="tnum mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 font-mono text-[0.7rem] text-muted-foreground">
            <span>{students.length || 14} Students</span>
            <span aria-hidden="true">·</span>
            <span>3 Languages</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-primary">2/2 Mastery Rule</span>
          </footer>
        </motion.section>

        {/* Desktop-only "how it works" strip: balances wide screens without pushing sign-in down on phones */}
        <motion.ol
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16, ease: EASE }}
          aria-label={t("loginStepsLabel")}
          className="hidden grid-cols-3 gap-6 border-t border-line-2 pt-6 lg:col-span-12 lg:grid xl:gap-10 xl:pt-8"
        >
          {(
            [
              ["01", t("loginStep1Title"), t("loginStep1Body")],
              ["02", t("loginStep2Title"), t("loginStep2Body")],
              ["03", t("loginStep3Title"), t("loginStep3Body")],
            ] as const
          ).map(([n, title, body]) => (
            <li key={n} className="flex gap-3.5">
              <span className="tnum font-mono text-sm font-bold text-primary xl:text-base">{n}</span>
              <div className="min-w-0">
                <h2 className="text-[0.95rem] font-semibold text-foreground xl:text-base 2xl:text-[1.08rem]">{title}</h2>
                <p className="mt-1 max-w-[46ch] text-[0.84rem] leading-relaxed text-muted-foreground xl:text-[0.9rem] 2xl:text-[0.96rem]">{body}</p>
              </div>
            </li>
          ))}
        </motion.ol>
      </main>

      <div className="relative z-10 mx-auto w-full max-w-[1680px] px-4 pb-6 sm:px-8 lg:px-12">
        <AppFooter />
      </div>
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
  const firstName = student.name.split(" ")[0] ?? student.name;
  const isFresh = student.id === "arjun" && student.attemptCount === 0;
  const sub =
    student.language === "bn"
      ? "বাংলা"
      : isFresh
        ? "Fresh Start"
        : `${student.activeMisconceptions} Active`;

  return (
    <TiltCard maxTilt={2.4} scale={1.01} disabled={disabled} className="rounded-[9px]">
      <button
        type="button"
        onClick={onSelect}
        disabled={disabled}
        className={cn(
          "flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-[9px] border border-l-[2.5px] px-3 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_6px_16px_-8px_rgba(20,23,26,0.14)] active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-60",
          isFresh
            ? "border-teal-line border-l-[#0D6E6E] bg-cobalt-tint/55 hover:border-primary"
            : "border-border border-l-[#0D6E6E]/40 bg-background hover:border-line-2 hover:border-l-[#0D6E6E] hover:bg-white"
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn("size-1.5 shrink-0 rounded-full", isFresh ? "bg-primary" : student.activeMisconceptions > 0 ? "bg-amber" : "bg-faint")}
          />
          <span className="truncate text-xs font-bold text-foreground">{firstName}</span>
        </div>

        <span
          className={cn(
            "tnum shrink-0 font-mono text-[0.68rem] font-semibold",
            isFresh || student.language === "bn" ? "text-primary" : "text-terra"
          )}
        >
          {loading ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : sub}
        </span>
      </button>
    </TiltCard>
  );
}
