import { Database, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/types";
import { BrandLockup } from "@/components/brand";
import { examName, subjectName } from "@/lib/curriculum";
import { DemoTour } from "@/features/student/demo-tour";
import { useApp } from "@/state/app-state";

export function AppHeader() {
  const { t, lang, setLang, user, bootstrap, signOut, setMemoryVaultOpen, studentStepper, subjectId } = useApp();
  const [signingOut, setSigningOut] = useState(false);

  const studentProfile = user?.role === "student" ? bootstrap?.students.find((s) => s.id === user.userId) : null;
  const examLabel = examName(bootstrap, user?.exam ?? studentProfile?.examId, lang) || user?.examLabel || studentProfile?.exam;
  const lockedSubject = user?.role === "teacher" ? subjectName(bootstrap, user.subject, lang) || user.subjectLabel : null;
  const displayName =
    (user?.role === "teacher" && lang === "bn" && bootstrap?.teachers.find((x) => x.id === user.userId)?.nameBn) || user?.displayName;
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
    <header className="print-hide sticky top-0 z-30 border-b border-border bg-background/92 backdrop-blur-[6px]">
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
                  <UserRound className="hidden size-3.5 shrink-0 text-primary sm:block" aria-hidden="true" />
                )}
                <span className="truncate">
                  {/* phones: a student's first name leaves room for the controls */}
                  {user.role === "student" ? (
                    <>
                      {displayName?.split(" ")[0]}
                      <span className="hidden sm:inline"> {displayName?.split(" ").slice(1).join(" ")}</span>
                    </>
                  ) : (
                    displayName
                  )}
                </span>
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

        {/* Right: Demo Tour (Student) + EN/বাংলা + Memory Vault (Student) + Sign Out */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {user?.role === "student" && studentStepper && <DemoTour stepper={studentStepper} />}
          <Segmented<Lang>
            size="sm"
            label={t("languageLabel")}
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
