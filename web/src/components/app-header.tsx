import { Check, Command as CommandIcon, Database, LogOut, RotateCcw, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { Kbd } from "@/components/bits";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

export function AppHeader() {
  const { t, lang, setLang, user, bootstrap, signOut, setPaletteOpen, setMemoryVaultOpen, studentStepper } = useApp();
  const [signingOut, setSigningOut] = useState(false);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  const studentProfile = user?.role === "student" ? bootstrap?.students.find((s) => s.id === user.userId) : null;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="print-hide sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-[4px]">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand + Active User & Class/Exam */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-[7px] border border-teal-line bg-cobalt-tint font-bengali text-base leading-none font-bold text-primary"
          >
            শ
          </div>

          <div className="flex min-w-0 items-baseline gap-2">
            <span className="font-editorial text-[1.2rem] leading-none font-semibold tracking-[-0.025em] text-foreground">
              Shikkhok
            </span>
            <span lang="bn" className="hidden font-bengali text-xs font-semibold text-terra sm:inline">
              শিক্ষক
            </span>
          </div>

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
                {studentProfile?.exam && (
                  <span className="hidden text-muted-foreground sm:inline">· {studentProfile.exam}</span>
                )}
              </div>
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

        {/* Right: EN/বাংলা + Memory Vault (Student) + ⌘K (Teacher) + Switch Role */}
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

          {user?.role === "teacher" && (
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden h-8 cursor-pointer items-center gap-1 rounded-[7px] border border-border bg-white px-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-line-2 hover:text-foreground active:scale-[0.98] md:inline-flex"
              aria-label="Open quick actions"
            >
              <CommandIcon className="size-3" aria-hidden="true" />
              <Kbd>{isMac ? "⌘" : "Ctrl"}K</Kbd>
            </button>
          )}

          {user && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 bg-white px-2.5 text-xs"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              aria-label={t("switchRoleBtn")}
              title={t("switchRoleBtn")}
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t("switchRoleBtn")}</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
