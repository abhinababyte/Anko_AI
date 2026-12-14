import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import { App } from "./App";
import { AppStateProvider } from "./state/app-state";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* reducedMotion="user": springs and layout animations respect prefers-reduced-motion */}
    <MotionConfig reducedMotion="user">
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </MotionConfig>
  </StrictMode>
);
