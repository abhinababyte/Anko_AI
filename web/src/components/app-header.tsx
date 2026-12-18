import { Check, Database, LogOut, RotateCcw, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/types";
import { BrandLockup } from "@/components/brand";
import { examName, subjectName } from "@/lib/curriculum";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export function AppHeader() {
  const { t, lang, setLang, user, bootstrap, signOut, setMemoryVaultOpen, studentStepper, subjectId } = useApp();
  const [signingOut, setSigningOut] = useState(false);

  const studentProfile = user?.role === "student" ? bootstrap?.students.find((s) => s.id === user.userId) : null;
  const examLabel = examName(bootstrap, user?.exam ?? studentProfile?.examId, lang) || user?.examLabel || studentProfile?.exam;
  const lockedSubject = user?.role === "teacher" ? subjectName(bootstrap, user.subject, lang) || user.subjectLabel : null;
  const studentSubject = user?.role === "student" ? subjectName(bootstrap, subjectId, lang) : null;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="print-hide sticky top-0 z-30 border-b border-border bg-[#F4F8FC]/92 backdrop-blur-[6px]">
      <div className="mx-auto flex h-14 w-full max-w-[1680px] px-4 sm:px-8 lg:px-12 items-center justify-between gap-3">
        {/* Left: Brand + Active User & Class/Exam */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {/* on phones the signed-in chip needs the room: keep just the logo mark there */}
          <BrandLockup wordmarkClassName={user ? "hidden sm:flex" : "flex"} />

          {user && (
            <>
              <span aria-hidden="true" className="hidden h-4 w-px bg-border sm:inline-block" />
              <div className="inline-flex min-w-0 items-center gap-1.5 rounded-[7px] border border-border bg-white px-2.5 py-1 text-xs font-semibold text-foreground">
                {user.role === "teacher" ? (
                  <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <UserRound className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                )}
                <span className="truncate">{user.displayName}</span>
                {examLabel && <span className="hidden text-muted-foreground sm:inline">· {examLabel}</span>}
                {lockedSubject && (
                  <span className="hidden text-muted-foreground sm:inline" title={`${t("lockedScope")} ${examLabel} · ${lockedSubject}`}>
                    · {lockedSubject}
                  </span>
                )}
              </div>
              {studentSubject && (
                <span className="hidden items-center rounded-[7px] border border-teal-line bg-cobalt-tint px-2 py-1 text-[0.7rem] font-bold text-cobalt-ink xl:inline-flex">
                  {studentSubject}
                </span>
              )}
            </>
          )}
        </div>

        {/* Center (Desktop Student View): Compact Inline 4-Step Demo Stepper */}
        {user?.role === "student" && studentStepper && (
          <nav
            aria-label="4-step walkthrough"
            className="hidden items-center gap-1 rounded-[9px] border border-border bg-paper-2/75 px-2 py-1 lg:flex"
          >
            {(
              [
                {
                  key: "save",
                  n: "1",
                  label: "Save",
                  title: studentStepper.isArjun ? "Fill wrong attempt (2/5)" : `Fill trap${studentStepper.trapHint ? ` (${studentStepper.trapHint})` : ""}`,
                  onClick: studentStepper.onFillWrong,
                },
                {
                  key: "return",
                  n: "2",
                  label: "Return",
                  title: "Advance +3 days",
                  onClick: studentStepper.onAdvance,
                },
                {
                  key: "retrieve",
                  n: "3",
                  label: "Recall",
                  title: "Open adaptive recall",
                  onClick: studentStepper.onRecall,
                },
                {
                  key: "master",
                  n: "4",
                  label: "Retire",
                  title: "Fill correct solution",
                  onClick: studentStepper.onFillRight,
                },
              ] as const
            ).map((step, i) => {
              const state = studentStepper.steps[step.key];
              return (
                <div key={step.key} className="flex items-center gap-1">
                  <button
                    type="button"
                    title={step.title}
                    disabled={studentStepper.busy}
                    onClick={step.onClick}
                    className={cn(
                      "inline-flex h-6.5 cursor-pointer items-center gap-1 rounded-[6px] px-2 text-[0.72rem] font-semibold transition-colors active:scale-[0.98] disabled:opacity-50",
                      state === "done"
                        ? "bg-emerald-tint text-primary"
                        : state === "active"
                          ? "border border-amber-line bg-amber-tint text-terra"
                          : "bg-white/75 text-ink-2 hover:bg-white hover:text-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "tnum grid size-4 place-items-center rounded-full font-mono text-[0.6rem] font-bold",
                        state === "done"
                          ? "bg-primary text-white"
                          : state === "active"
                            ? "bg-amber text-white"
                            : "bg-paper-2 text-muted-foreground"
                      )}
                    >
                      {state === "done" ? <Check className="size-2.5" strokeWidth={3} aria-hidden="true" /> : step.n}
                    </span>
                    {step.label}
                  </button>
                  {i < 3 && (
                    <span aria-hidden="true" className="text-[0.68rem] text-line-2">
                      →
                    </span>
                  )}
                </div>
              );
            })}

            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            <button
              type="button"
              title="Reset cohort demo"
              disabled={studentStepper.busy}
              onClick={studentStepper.onReset}
              className="inline-flex h-6.5 cursor-pointer items-center gap-1 rounded-[6px] px-1.5 text-[0.7rem] font-semibold text-muted-foreground transition-colors hover:bg-white hover:text-foreground active:scale-[0.98] disabled:opacity-50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Reset
            </button>
          </nav>
        )}

        {/* Right: EN/বাংলা + Memory Vault (Student) + Sign Out */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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

          {user?.role === "student" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 bg-white px-2.5 text-xs"
              onClick={() => setMemoryVaultOpen(true)}
              aria-label={t("memoryVaultBtn")}
              title={t("memoryVaultBtn")}
            >
              <Database className="size-3.5 text-primary" aria-hidden="true" />
              <span className="hidden sm:inline">{t("memoryVaultBtn")}</span>
            </Button>
          )}

          {user && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 bg-white px-2.5 text-xs"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              aria-label={t("signOutBtn")}
              title={t("signOutBtn")}
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t("signOutBtn")}</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
