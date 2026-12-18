import { motion } from "motion/react";
import { lazy, Suspense } from "react";
import { Toaster } from "sonner";
import { AppHeader } from "@/components/app-header";
import { ErrorBanner } from "@/components/bits";
import { AppFooter } from "@/components/brand";
import { ErrorBoundary } from "@/components/error-boundary";
import { WorkspaceBootSkeleton } from "@/components/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LoginPage } from "@/features/auth/login-page";
import { useMediaQuery } from "@/lib/helpers";
import { useApp } from "@/state/app-state";

const EASE = [0.22, 1, 0.36, 1] as const;

// each role only downloads its own workspace (the login page stays light)
const StudentWorkspace = lazy(() => import("@/features/student/student-workspace").then((m) => ({ default: m.StudentWorkspace })));
const TeacherWorkspace = lazy(() => import("@/features/teacher/teacher-workspace").then((m) => ({ default: m.TeacherWorkspace })));

export function App() {
  const { user, authLoading, bootError, reloadBootstrap, t } = useApp();
  // toasts stay clear of the bottom-right "Ask অঙ্ক AI" launcher and its chat panel:
  // bottom-left on wider screens, top (under the sticky header) on phones
  const phone = useMediaQuery("(max-width: 639px)");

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
          <ErrorBoundary>
            <LoginPage />
          </ErrorBoundary>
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

          <div className="app-shell mx-auto w-full max-w-[1680px] px-4 sm:px-8 lg:px-12 pt-4 pb-20 md:pb-8">
            {bootError && (
              <ErrorBanner
                message={`Could not reach the API: ${bootError}`}
                onRetry={() => void reloadBootstrap()}
                retryLabel={t("retryBtn")}
                className="mb-4"
              />
            )}

            <ErrorBoundary resetKeys={[user.role, user.userId]}>
              <Suspense fallback={<WorkspaceBootSkeleton />}>
                {user.role === "teacher" ? <TeacherWorkspace /> : <StudentWorkspace studentId={user.userId} />}
              </Suspense>
            </ErrorBoundary>

            <AppFooter className="mt-6" />
          </div>
        </motion.div>
      )}

      <Toaster
        position={phone ? "top-center" : "bottom-left"}
        offset={{ bottom: 18, left: 20 }}
        mobileOffset={{ top: 64, right: 12, left: 12 }}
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
