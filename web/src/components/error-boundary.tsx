import { AlertTriangle, LogOut, RotateCcw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/state/app-state";

interface Props {
  children: ReactNode;
  /** When any of these change (e.g. the signed-in user), a tripped boundary resets itself. */
  resetKeys?: unknown[];
}

interface State {
  error: Error | null;
}

/**
 * Catches render errors in the workspace so a UI bug shows a recoverable card
 * instead of React unmounting the whole tree into a blank white page.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ui] workspace crashed:", error, info.componentStack);
  }

  override componentDidUpdate(prev: Props) {
    const a = prev.resetKeys ?? [];
    const b = this.props.resetKeys ?? [];
    if (this.state.error && (a.length !== b.length || a.some((v, i) => !Object.is(v, b[i])))) {
      this.setState({ error: null });
    }
  }

  reset = () => this.setState({ error: null });

  override render() {
    if (this.state.error) return <CrashCard error={this.state.error} onRetry={this.reset} />;
    return this.props.children;
  }
}

function CrashCard({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { t, signOut } = useApp();
  return (
    <div role="alert" className="mx-auto my-10 max-w-xl rounded-[14px] border border-amber-line bg-white p-6 text-center shadow-[var(--shadow-card)]">
      <AlertTriangle className="mx-auto size-7 text-amber" aria-hidden="true" />
      <h2 className="font-editorial mt-3 text-xl font-semibold">{t("errorTitle")}</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">{t("errorBody")}</p>
      <p className="mt-3 rounded-[8px] bg-paper-2 px-3 py-2 font-mono text-xs break-words text-ink-2">{error.message}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          {t("errorRetry")}
        </Button>
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          {t("errorReload")}
        </Button>
        <Button type="button" variant="ghost" onClick={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {t("switchRoleBtn")}
        </Button>
      </div>
    </div>
  );
}
