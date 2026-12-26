import { ArrowDown, ArrowRight, ArrowUp, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SECTION_ID = "how-it-works";

/** Quiet link at the bottom edge of the hero. Scrolling is smooth from CSS (instant with reduced motion). */
export function ShowcaseAnchor() {
  return (
    <a
      href={`#${SECTION_ID}`}
      onClick={(e) => {
        e.preventDefault(); // keep the hash out of the URL, so signing in and out never jumps the page
        const section = document.getElementById(SECTION_ID);
        section?.scrollIntoView({ block: "start" });
        section?.focus({ preventScroll: true });
      }}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-[7px] px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
    >
      <ArrowDown className="size-3.5" aria-hidden="true" />
      How it works
    </a>
  );
}

const CAPABILITIES: ReactNode[] = [
  "Real Geniffy cloud memory",
  "4 exam boards",
  <>
    EN · <span lang="bn" className="leading-none">বাংলা</span> · Banglish + Voice
  </>,
  "Printable bilingual worksheets",
];

/** Everything below the login hero. English-only, like the rest of the login page. */
export function LoginShowcase({ onChooseProfile }: { onChooseProfile: () => void }) {
  return (
    <>
      <section
        id={SECTION_ID}
        tabIndex={-1}
        aria-labelledby="how-it-works-title"
        className="border-t border-border bg-paper-2/40 outline-none"
      >
        <div className="mx-auto w-full max-w-[1680px] px-4 pt-12 pb-8 sm:px-8 sm:pt-14 lg:px-12">
          <p className="font-mono text-[0.7rem] font-semibold tracking-[0.08em] text-muted-foreground">HOW IT WORKS</p>
          <h2
            id="how-it-works-title"
            className="mt-2 font-editorial text-[1.5rem] leading-[1.15] font-semibold tracking-[-0.02em] text-foreground sm:text-[1.9rem] xl:text-[2.2rem]"
          >
            Built around how students actually unlearn mistakes.
          </h2>
          <p className="mt-2.5 text-[0.86rem] leading-relaxed text-ink-2 sm:text-[0.92rem]">
            No generic drills or black-box scores — every session reads, tests, and retires real reasoning slips.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <FeatureCard index="/01" title="Private Mistake Memory" rule="border-t-terra" tone="text-terra" sketch={<MemorySketch />}>
              Every student gets an isolated Geniffy memory space storing both the wrong answer and verbatim reasoning in English,{" "}
              <span lang="bn" className="leading-none">বাংলা</span>, or Banglish — inspectable and erasable anytime via{" "}
              <strong className="font-semibold whitespace-nowrap text-foreground">Forget Me</strong>.
            </FeatureCard>

            <FeatureCard index="/02" title="Live OFF vs. ON Proof" rule="border-t-primary" tone="text-primary" sketch={<ProofSketch />}>
              Toggle memory off or open a side-by-side comparison on the exact same question. Query what Geniffy remembers, then clear
              each trap only with <strong className="font-semibold text-foreground">2 consecutive independent solves</strong>.
            </FeatureCard>

            <FeatureCard index="/03" title="Exam-Locked Teacher Radar" rule="border-t-emerald" tone="text-emerald" sketch={<RadarSketch />}>
              Teachers sign in strictly locked to one exam and subject (Madhyamik, HS Science, WBJEE, NEET) — ranking shared
              misconceptions, flagging confident blind spots, reopening relapsed traps, and printing bilingual worksheets.
            </FeatureCard>
          </div>

          <ul
            aria-label="What is built in"
            data-testid="capabilities"
            className="tnum mt-8 grid grid-cols-1 gap-x-6 gap-y-2 border-y border-border py-3.5 font-mono text-[0.7rem] font-medium text-ink-2 sm:grid-cols-2 lg:flex lg:justify-between"
          >
            {CAPABILITIES.map((label, i) => (
              <li key={i} className="lg:whitespace-nowrap">
                {label}
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <p className="text-[0.92rem] leading-relaxed text-ink-2">
              <span className="font-semibold text-foreground">Ready to test live?</span> Pick Arjun (fresh start), Rohan (active traps), or
              Anirban Sir (teacher view).
            </p>
            <Button type="button" className="h-9.5 shrink-0" onClick={onChooseProfile}>
              Choose a demo profile
              <ArrowUp className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-background" data-testid="login-footer">
        <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-x-6 gap-y-1 px-4 py-4 text-xs text-muted-foreground sm:px-8 md:flex-row md:justify-between lg:px-12">
          <p>
            © 2026 <span lang="bn" className="leading-none">অঙ্ক</span> AI · Adaptive Exam &amp; Subject Learning
          </p>
          <p>Team TensorForge · Studio1 Buildathon 2026 · Memory by Geniffy</p>
        </div>
      </footer>
    </>
  );
}

function FeatureCard({
  index,
  title,
  rule,
  tone,
  sketch,
  children,
}: {
  index: string;
  title: string;
  rule: string;
  tone: string;
  sketch: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className={cn("flex min-w-0 flex-col rounded-[12px] border border-t-2 border-border bg-white p-5 xl:p-6", rule)}>
      <p className={cn("tnum font-mono text-xs font-bold", tone)}>{index}</p>
      <h3 className="mt-1.5 text-base leading-snug font-bold text-foreground">{title}</h3>
      <p className="mt-2 mb-5 text-[0.82rem] leading-relaxed text-ink-2">{children}</p>
      {/* sketches line up along the bottom of the row */}
      <div className="mt-auto">{sketch}</div>
    </article>
  );
}

/** A saved mistake: the student's own words, then the space they went to. */
function MemorySketch() {
  return (
    <div className="flex h-[104px] flex-col justify-between rounded-[8px] border border-border bg-paper p-3">
      <p className="text-[0.95rem] text-foreground">
        <span className="rounded-[3px] bg-amber-tint box-decoration-clone px-1.5 py-0.5 font-mono font-semibold">“x² = 16 → x = 4”</span>
      </p>
      <p className="flex items-center gap-1.5 font-mono text-[0.7rem] font-medium text-terra">
        <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
        student_rohan · saved
      </p>
    </div>
  );
}

/** The same question, without and with memory. */
function ProofSketch() {
  return (
    <div className="grid h-[104px] grid-cols-2 gap-2 text-xs">
      <div className="flex min-w-0 flex-col justify-between rounded-[8px] border border-dashed border-line-2 bg-paper-2 p-3">
        <span className="font-mono text-[0.7rem] font-bold text-muted-foreground">OFF</span>
        <span className="leading-snug font-medium text-ink-2">Generic drill</span>
      </div>
      <div className="flex min-w-0 flex-col justify-between rounded-[8px] border border-primary bg-white p-3">
        <span className="flex items-center justify-between gap-2">
          <span className="font-mono text-[0.7rem] font-bold text-primary">ON</span>
          <span className="flex gap-1" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-emerald" />
            <span className="size-2.5 rounded-full bg-emerald" />
          </span>
        </span>
        <span className="leading-snug font-semibold text-foreground">
          Targets trap · <span className="tnum font-mono text-emerald">2/2</span>
        </span>
      </div>
    </div>
  );
}

/** Shape of the teacher's radar bar. No numbers: it is a sketch, not class data. */
function RadarSketch() {
  return (
    <div className="flex h-[104px] flex-col justify-between rounded-[8px] border border-border bg-paper p-3">
      <span className="inline-flex items-center gap-1.5 self-start rounded-[6px] border border-emerald-line bg-emerald-tint px-2 py-0.5 font-mono text-[0.7rem] font-semibold text-emerald">
        <Lock className="size-3 shrink-0" aria-hidden="true" />
        WBJEE · Physics
      </span>
      <div>
        <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
          <span className="flex-[3] bg-amber-fill" />
          <span className="flex-[2] bg-emerald" />
        </div>
        <div className="mt-1.5 flex justify-between text-[0.7rem] font-semibold">
          <span className="text-terra">Active</span>
          <span className="text-emerald">Mastered</span>
        </div>
      </div>
    </div>
  );
}
