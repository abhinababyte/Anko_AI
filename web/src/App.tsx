import { Command as CommandIcon } from "lucide-react";
import { motion } from "motion/react";
import { Toaster } from "sonner";
import { Kbd, StatusPill } from "@/components/bits";
import { CommandPalette } from "@/components/command-palette";
import { Segmented } from "@/components/segmented";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MemoryTab } from "@/features/memory/memory-tab";
import { StudentTab } from "@/features/student/student-tab";
import { TeacherTab } from "@/features/teacher/teacher-tab";
import type { Lang, TabId } from "@/lib/types";
import { useApp } from "@/state/app-state";

const TABS: Array<{ id: TabId; key: "tabStudent" | "tabTeacher" | "tabMemory" }> = [
  { id: "student", key: "tabStudent" },
  { id: "teacher", key: "tabTeacher" },
  { id: "memory", key: "tabMemory" },
];

export function App() {
  const { t, lang, setLang, tab, setTab, geniffy, llmMode, setPaletteOpen, bootError } = useApp();
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <TooltipProvider>
      <div className="app-shell mx-auto max-w-[1240px] px-4 pt-4 pb-12 sm:px-6 sm:pt-6 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-4 pb-5 sm:items-center">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <div aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground font-bengali text-[1.35rem] leading-none font-bold text-white sm:size-11">
              শ
            </div>
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[1.2rem] font-extrabold tracking-[-0.02em] sm:text-[1.35rem]">
                Shikkhok
                <span lang="bn" className="font-bengali text-base font-semibold tracking-normal text-terra">
                  শিক্ষক
                </span>
                <span className="self-center rounded-full border border-line-2 px-2 py-px text-[0.68rem] font-semibold tracking-normal text-muted-foreground">PS-03 · Geniffy Memory</span>
              </h1>
              <p className="max-w-[62ch] text-sm text-muted-foreground">{t("subtitle")}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={geniffy?.configured ? "ok" : "warn"}>
              {geniffy ? (geniffy.configured ? `Geniffy Connected (${geniffy.region || "in"})` : "Demo Preview (add a Geniffy key to .env)") : "Checking Geniffy…"}
            </StatusPill>
            <StatusPill tone={llmMode === "adaptive-local" ? "neutral" : "ok"} title="Who phrases tutor replies">
              {llmMode === "adaptive-local" ? "Local engine" : `LLM: ${llmMode}`}
            </StatusPill>
            <Segmented<Lang>
              label="Language"
              value={lang}
              onChange={setLang}
              options={[
                { value: "en", label: "English" },
                { value: "bn", label: "বাংলা", lang: "bn" },
              ]}
            />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden cursor-pointer items-center gap-1.5 rounded-[9px] border border-line-2 bg-white px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-ink-2 hover:text-foreground sm:inline-flex"
              aria-label="Open quick switcher"
            >
              <CommandIcon className="size-3.5" aria-hidden="true" />
              {t("quickSwitch")}
              <Kbd>{isMac ? "⌘" : "Ctrl"} K</Kbd>
            </button>
          </div>
        </header>

        {bootError && <p className="mb-4 rounded-[10px] bg-[#fbe8eb] px-4 py-3 text-sm font-semibold text-destructive">Could not reach the API: {bootError}</p>}

        <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)}>
          <nav className="mb-6 overflow-x-auto border-b border-line-2 [scrollbar-width:none]">
            <TabsList variant="line" className="h-auto gap-6 rounded-none bg-transparent p-0">
              {TABS.map((tb) => (
                <TabsTrigger
                  key={tb.id}
                  value={tb.id}
                  className="relative h-auto flex-none cursor-pointer rounded-none border-0 bg-transparent px-0 after:hidden pt-2.5 pb-3 text-[0.94rem] font-semibold text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none focus-visible:rounded-md focus-visible:border-0 focus-visible:bg-cobalt-tint! focus-visible:outline-none focus-visible:ring-0"
                >
                  {t(tb.key)}
                  {tab === tb.id && (
                    <motion.span layoutId="tab-underline" className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </nav>

          {TABS.map((tb) => (
            <TabsContent key={tb.id} value={tb.id} className="outline-none">
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
                {tb.id === "student" && <StudentTab />}
                {tb.id === "teacher" && <TeacherTab />}
                {tb.id === "memory" && <MemoryTab />}
              </motion.div>
            </TabsContent>
          ))}
        </Tabs>

        <footer className="print-hide mt-8 text-center text-sm text-muted-foreground">
          Shikkhok · Studio1 Buildathon 2026 · PS-03 · synthetic test cohort only — no real student data.
        </footer>
      </div>

      <CommandPalette />
      <Toaster
        position="bottom-right"
        closeButton
        toastOptions={{
          classNames: {
            toast: "!rounded-xl !border !border-border !bg-white !text-foreground !shadow-[var(--shadow-float)] !font-sans",
            description: "!text-muted-foreground",
            success: "[&_[data-icon]]:!text-emerald",
            error: "[&_[data-icon]]:!text-destructive",
          },
        }}
      />
    </TooltipProvider>
  );
}
