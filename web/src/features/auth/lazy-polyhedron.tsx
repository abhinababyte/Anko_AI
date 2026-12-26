import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";

// three.js + @react-three/fiber are ~1 MB: load them in their own chunk, only on the login page.
const MemoryPolyhedron = lazy(() => import("./memory-polyhedron").then((m) => ({ default: m.MemoryPolyhedron })));

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** One footprint for the 3D scene and its placeholder, so the layout never jumps while it loads or if it can't run. */
export const SCENE_SIZE = "h-[176px] w-[212px] xl:h-[190px] 2xl:h-[250px] 2xl:w-[270px]";

function PolyhedronPlaceholder() {
  return (
    <div className="relative flex items-center justify-center" aria-hidden="true">
      <div className={cn("grid place-items-center", SCENE_SIZE)}>
        <div className="size-[104px] rotate-45 rounded-[22px] border border-line-2 bg-paper-2/70 2xl:size-[140px]" />
      </div>
    </div>
  );
}

/** A WebGL context loss or three.js error must never take down the login page. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(err: unknown) {
    console.info("[login] 3D scene disabled:", err instanceof Error ? err.message : err);
  }
  override render() {
    return this.state.failed ? <PolyhedronPlaceholder /> : this.props.children;
  }
}

export function LazyMemoryPolyhedron(props: { lang: Lang; activeStageIndex?: number; withMemory?: boolean; onStageSelect?: (index: number) => void; className?: string }) {
  const [webgl] = useState(hasWebGL);
  if (!webgl) return <PolyhedronPlaceholder />;
  return (
    <SceneBoundary>
      <Suspense fallback={<PolyhedronPlaceholder />}>
        <MemoryPolyhedron {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
