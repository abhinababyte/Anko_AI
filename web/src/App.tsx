import { motion } from "motion/react";
import { lazy, Suspense } from "react";
import { Toaster } from "sonner";
import { AppHeader } from "@/components/app-header";
import { ErrorBanner } from "@/components/bits";
import { CommandPalette } from "@/components/command-palette";
import { WorkspaceBootSkeleton } from "@/components/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LoginPage } from "@/features/auth/login-page";
import { useApp } from "@/state/app-state";

const EASE = [0.22, 1, 0.36, 1] as const;

// each role only downloads its own workspace (the login page stays light)
const StudentWorkspace = lazy(() => import("@/features/student/student-workspace").then((m) => ({ default: m.StudentWorkspace })));
const TeacherWorkspace = lazy(() => import("@/features/teacher/teacher-workspace").then((m) => ({ default: m.TeacherWorkspace })));

export function App() {
  const { user, authLoading, bootError, reloadBootstrap, t } = useApp();

  return (
    <TooltipProvider>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {authLoading ? (
        <motion.div key="boot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18, ease: EASE }}>
          <WorkspaceBootSkeleton />
        </motion.div>
      ) : !user ? (
        <motion.div
          key="login"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.24, ease: EASE }}
        >
          <LoginPage />
        </motion.div>
      ) : (
        <motion.div
          key={`workspace-${user.role}-${user.userId}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="min-h-dvh bg-background"
        >
          <AppHeader />

          <div className="app-shell mx-auto max-w-[1320px] px-4 pt-3 pb-10 sm:px-6 lg:px-8">
            {bootError && (
              <ErrorBanner
                message={`Could not reach the API: ${bootError}`}
                onRetry={() => void reloadBootstrap()}
                retryLabel={t("retryBtn")}
                className="mb-4"
              />
            )}

            <Suspense fallback={<WorkspaceBootSkeleton />}>
              {user.role === "teacher" ? <TeacherWorkspace /> : <StudentWorkspace studentId={user.userId} />}
            </Suspense>

            <footer className="print-hide mt-10 border-t border-line-2 pt-5 text-center text-xs text-muted-foreground">
              Shikkhok · Studio1 Buildathon 2026 · Synthetic cohort data only.
            </footer>
          </div>
        </motion.div>
      )}

      <CommandPalette />
      <Toaster
        position="bottom-right"
        offset={{ bottom: 18, right: 20 }}
        mobileOffset={{ bottom: 12, right: 12, left: 12 }}
        visibleToasts={2}
        duration={3200}
        gap={8}
        closeButton
        toastOptions={{
          classNames: {
            toast: "!rounded-xl !border !border-line-2 !bg-white !text-foreground !shadow-[var(--shadow-float)] !font-sans !max-w-[340px]",
            description: "!text-muted-foreground",
            success: "[&_[data-icon]]:!text-primary",
            error: "[&_[data-icon]]:!text-destructive",
          },
        }}
      />
    </TooltipProvider>
  );
}
