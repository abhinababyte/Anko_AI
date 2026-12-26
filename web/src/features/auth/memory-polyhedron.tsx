import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/types";
import { SCENE_SIZE } from "./lazy-polyhedron";

interface MemoryNodeInfo {
  id: string;
  position: [number, number, number];
  targetRotY: number;
  targetRotX: number;
  labelEn: string;
  labelBn: string;
  stateEn: string;
  stateBn: string;
  tone: "red" | "amber" | "teal" | "ink";
}

const MEMORY_NODES: MemoryNodeInfo[] = [
  {
    id: "saved",
    position: [1.05, 0.65, 0.55],
    targetRotY: -0.45,
    targetRotX: 0.14,
    labelEn: "01 · (a − b)² → a² − b²",
    labelBn: "০১ · (a − b)² → a² − b²",
    stateEn: "Trap Saved · 0/2 Streak",
    stateBn: "ভুল সেভ হয়েছে · ০/২",
    tone: "red",
  },
  {
    id: "recalled",
    position: [0.22, -1.08, 0.65],
    targetRotY: 0.35,
    targetRotX: -0.22,
    labelEn: "02 · (x − 3)² Recalled",
    labelBn: "০২ · (x − 3)² পুনরুদ্ধার",
    stateEn: "Targets -2ab · 1/2 Streak",
    stateBn: "-2ab লক্ষ্য · ১/২ স্ট্রিক",
    tone: "amber",
  },
  {
    id: "mastered",
    position: [-1.02, 0.52, 0.62],
    targetRotY: 1.05,
    targetRotX: 0.12,
    labelEn: "03 · a² − 2ab + b²",
    labelBn: "০৩ · a² − 2ab + b²",
    stateEn: "Mastered · 2/2 Retired",
    stateBn: "আয়ত্ত · ২/২ রিটায়ার্ড",
    tone: "teal",
  },
  {
    id: "exponents",
    position: [-0.45, -0.78, -0.88],
    targetRotY: 2.3,
    targetRotX: -0.15,
    labelEn: "Indices · Power Rule",
    labelBn: "সূচক · ঘাতের নিয়ম",
    stateEn: "Mastered · Retired",
    stateBn: "আয়ত্ত · রিটায়ার্ড",
    tone: "teal",
  },
  {
    id: "ratio",
    position: [0.58, 0.15, -1.08],
    targetRotY: -2.1,
    targetRotX: 0.08,
    labelEn: "Ratio · Cross Check",
    labelBn: "অনুপাত · যাচাই",
    stateEn: "Indexed in Memory",
    stateBn: "মেমরিতে সংরক্ষিত",
    tone: "ink",
  },
];

const STAGE_NODE_IDS = ["saved", "recalled", "mastered"] as const;

/** Tag shown while the login card compares against a tutor without memory. */
const NO_MEMORY_NODE: MemoryNodeInfo = {
  ...MEMORY_NODES[0]!,
  labelEn: "(a − b)² → a² − b²",
  labelBn: "(a − b)² → a² − b²",
  stateEn: "Not saved · Repeats next time",
  stateBn: "সেভ হয়নি · আবার একই ভুল",
};

function PolyhedronScene({
  pointer,
  reducedMotion,
  targetNodeIdRef,
  onHoverNode,
}: {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
  targetNodeIdRef: React.MutableRefObject<string>;
  onHoverNode: (id: string) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const matRefs = useRef<Record<string, THREE.MeshStandardMaterial | null>>({});
  const spinOffsetRef = useRef(0);

  const wireGeometry = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(1.22, 1);
    return new THREE.WireframeGeometry(ico);
  }, []);

  const coreGeometry = useMemo(() => new THREE.IcosahedronGeometry(1.2, 1), []);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;

    const activeId = targetNodeIdRef.current;
    const targetNode = MEMORY_NODES.find((n) => n.id === activeId) ?? MEMORY_NODES[0];

    if (!reducedMotion) {
      spinOffsetRef.current += delta * 0.16;
      const desiredY = targetNode.targetRotY + Math.sin(spinOffsetRef.current) * 0.24 + pointer.current.x * 0.24;
      const desiredX = targetNode.targetRotX + pointer.current.y * 0.28 + Math.sin(state.clock.elapsedTime * 0.45) * 0.06;
      const desiredZ = -pointer.current.x * 0.16;

      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, desiredY, 0.08);
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, desiredX, 0.08);
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, desiredZ, 0.08);
    } else {
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetNode.targetRotY + pointer.current.x * 0.2, 0.08);
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetNode.targetRotX + pointer.current.y * 0.2, 0.08);
    }

    // Smooth 60fps lerp for every node's scale & emissive intensity without React re-renders
    for (const node of MEMORY_NODES) {
      const isHighlighted = node.id === activeId;
      const mesh = meshRefs.current[node.id];
      const mat = matRefs.current[node.id];
      if (mesh) {
        const targetScale = isHighlighted ? 1.48 : 0.96;
        const nextScale = THREE.MathUtils.lerp(mesh.scale.x, targetScale, 0.08);
        mesh.scale.setScalar(nextScale);
      }
      if (mat) {
        const targetEmissive = isHighlighted ? 0.58 : 0.12;
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, 0.08);
      }
    }
  });

  return (
    // raised a little, so the tag below never hides the "recalled" node
    <group ref={groupRef} position={[0, 0.2, 0]}>
      {/* Translucent slate core */}
      <mesh geometry={coreGeometry}>
        <meshStandardMaterial color="#DCE5F0" transparent opacity={0.38} roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Fine slate wireframe */}
      <lineSegments geometry={wireGeometry}>
        <lineBasicMaterial color="#8494AB" transparent opacity={0.5} />
      </lineSegments>

      {/* Interactive misconception nodes */}
      {MEMORY_NODES.map((node) => {
        const color =
          node.tone === "red"
            ? "#DC2626"
            : node.tone === "amber"
              ? "#D97706"
              : node.tone === "teal"
                ? "#0B5E73"
                : "#14171A";
        return (
          <mesh
            key={node.id}
            ref={(el) => {
              meshRefs.current[node.id] = el;
            }}
            position={node.position}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHoverNode(node.id);
            }}
          >
            <sphereGeometry args={[0.105, 20, 20]} />
            <meshStandardMaterial
              ref={(el) => {
                matRefs.current[node.id] = el;
              }}
              color={color}
              emissive={color}
              emissiveIntensity={0.12}
              roughness={0.32}
              metalness={0.15}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Interactive 3D rotating memory polyhedron with zero boxy borders.
 * Never remounts the Canvas on stage changes; interpolates rotation and node glow at 60fps via lerp(0.08).
 */
export function MemoryPolyhedron({
  lang,
  activeStageIndex = 0,
  withMemory = true,
  onStageSelect,
  className,
}: {
  lang: Lang;
  activeStageIndex?: number;
  withMemory?: boolean;
  /** pointing at one of the three story nodes moves the trace card to that step as well */
  onStageSelect?: (index: number) => void;
  className?: string;
}) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const targetNodeIdRef = useRef<string>(STAGE_NODE_IDS[activeStageIndex] ?? "saved");

  const syncedId = withMemory ? (STAGE_NODE_IDS[activeStageIndex] ?? "saved") : "saved";
  targetNodeIdRef.current = syncedId;

  const selectNode = (id: string) => {
    const index = STAGE_NODE_IDS.findIndex((s) => s === id);
    if (withMemory && index >= 0) onStageSelect?.(index);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const displayNode = withMemory ? (MEMORY_NODES.find((n) => n.id === syncedId) ?? MEMORY_NODES[0]!) : NO_MEMORY_NODE;
  const bn = lang === "bn";

  return (
    <div
      className={cn("relative flex select-none items-center justify-center", className)}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      aria-label="Interactive 3D misconception memory graph"
    >
      <div className={SCENE_SIZE}>
        <Canvas camera={{ position: [0, 0, 4.15], fov: 40 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }}>
          <ambientLight intensity={1.15} />
          <directionalLight position={[4, 5, 4]} intensity={1.25} color="#FFFBEB" />
          <directionalLight position={[-4, -3, 2]} intensity={0.65} color="#CCFBF1" />
          <PolyhedronScene
            pointer={pointerRef}
            reducedMotion={reducedMotion}
            targetNodeIdRef={targetNodeIdRef}
            onHoverNode={selectNode}
          />
        </Canvas>
      </div>

      {/* Fixed-size floating tag: never wider than the scene */}
      <div
        data-testid="polyhedron-tag"
        className={cn(
          "pointer-events-none absolute right-0 bottom-0 left-0 mx-auto flex h-[44px] w-[204px] flex-col items-center justify-center rounded-[9px] border bg-white/95 px-2.5 text-center shadow-[var(--shadow-card)] backdrop-blur-xs transition-opacity duration-300",
          displayNode.tone === "teal"
            ? "border-emerald-line"
            : displayNode.tone === "amber"
              ? "border-amber-line"
              : displayNode.tone === "red"
                ? "border-danger-line"
                : "border-border"
        )}
      >
        <div className="flex max-w-full items-center justify-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0 rounded-full transition-colors duration-300",
              displayNode.tone === "red"
                ? "bg-destructive"
                : displayNode.tone === "amber"
                  ? "bg-amber-fill"
                  : displayNode.tone === "teal"
                    ? "bg-emerald"
                    : "bg-foreground"
            )}
          />
          <span className="truncate font-mono text-[0.66rem] font-bold text-foreground">
            {bn ? displayNode.labelBn : displayNode.labelEn}
          </span>
        </div>
        <div className="mt-0.5 max-w-full truncate text-[0.65rem] font-semibold text-muted-foreground">
          {bn ? displayNode.stateBn : displayNode.stateEn}
        </div>
      </div>
    </div>
  );
}
