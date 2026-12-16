import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";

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

/** Same footprint as the 3D scene, so the layout never jumps while it loads or if it can't run. */
function PolyhedronPlaceholder() {
  return (
    <div className="relative flex items-center justify-center" aria-hidden="true">
      <div className="h-[190px] w-[210px] sm:h-[210px] sm:w-[230px] xl:h-[240px] xl:w-[260px] 2xl:h-[330px] 2xl:w-[350px]">
        <div className="mx-auto mt-6 size-[140px] rotate-45 rounded-[28px] border border-line-2 bg-paper-2/70 sm:size-[150px]" />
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

export function LazyMemoryPolyhedron(props: { lang: Lang; activeStageIndex?: number; className?: string }) {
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
