import { Command } from "cmdk";
import { BookOpen, Brain, GraduationCap, Languages, LayoutDashboard, Search, UserRound } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useApp } from "@/state/app-state";

/** ⌘K / Ctrl+K quick switcher: students, topics, language, memory switch, tabs. */
export function CommandPalette() {
  const app = useApp();
  const { paletteOpen, setPaletteOpen, bootstrap } = app;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen]);

  const run = (fn: () => void) => {
    fn();
    setPaletteOpen(false);
  };

  return (
    <Command.Dialog
      open={paletteOpen}
      onOpenChange={setPaletteOpen}
      label="Quick switcher"
      filter={paletteFilter}
      overlayClassName="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-[2px] data-[state=open]:animate-in"
      contentClassName="fixed top-[14vh] left-1/2 z-50 w-[min(560px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-[14px] border bg-white shadow-[var(--shadow-float)]"
    >
      <div className="flex items-center gap-2 border-b px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <Command.Input
          autoFocus
          placeholder="Switch student, jump to a topic, toggle language or memory…"
          className="h-12 w-full bg-transparent text-[0.95rem] outline-none placeholder:text-faint"
        />
      </div>
      <Command.List className="max-h-[min(420px,60vh)] overflow-auto overscroll-contain p-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[0.68rem] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted-foreground">No matches.</Command.Empty>

        <Command.Group heading="Go to">
          <Item icon={<GraduationCap />} onSelect={() => run(() => app.setTab("student"))}>
            Student Tutor
          </Item>
          <Item icon={<LayoutDashboard />} onSelect={() => run(() => app.setTab("teacher"))}>
            Teacher Batch View
          </Item>
          <Item icon={<Brain />} onSelect={() => run(() => app.setTab("memory"))}>
            What Do You Remember?
          </Item>
        </Command.Group>

        <Command.Group heading="Switches">
          <Item icon={<Languages />} keywords={["bangla", "bengali", "language"]} onSelect={() => run(() => app.setLang(app.lang === "en" ? "bn" : "en"))}>
            {app.lang === "en" ? "Switch to বাংলা" : "Switch to English"}
          </Item>
          <Item icon={<Brain />} keywords={["memory", "on", "off", "compare"]} onSelect={() => run(() => app.setMemoryEnabled(!app.memoryEnabled))}>
            {app.memoryEnabled ? "Turn Memory OFF (stateless comparison)" : "Turn Memory ON"}
          </Item>
        </Command.Group>

        <Command.Group heading="Students">
          {(bootstrap?.students ?? []).map((s) => (
            <Item
              key={s.id}
              icon={<UserRound />}
              keywords={[s.id, s.exam]}
              onSelect={() =>
                run(() => {
                  app.setStudentId(s.id);
                  if (app.tab === "teacher") app.setTab("student");
                })
              }
              hint={`${s.activeMisconceptions} active · ${s.masteredMisconceptions} mastered`}
            >
              {s.name}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Topics">
          {["auto", ...(bootstrap?.topics ?? [])].map((tp) => (
            <Item
              key={tp}
              icon={<BookOpen />}
              keywords={["topic"]}
              onSelect={() =>
                run(() => {
                  app.setTopic(tp);
                  app.setTab("student");
                })
              }
            >
              {tp === "auto" ? "Auto (target active misconception)" : tp}
            </Item>
          ))}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}

/**
 * Word-prefix matching instead of cmdk's default fuzzy scoring, so "priya" finds Priya
 * and never ranks an unrelated command (fuzzy letters scattered across words) above her.
 */
function paletteFilter(value: string, search: string, keywords?: string[]): number {
  const q = search.trim().toLowerCase();
  if (!q) return 1;
  const words = [value, ...(keywords ?? [])].join(" ").toLowerCase().split(/[^\p{L}\p{N}]+/u);
  if (words.some((w) => w === q)) return 1;
  if (words.some((w) => w.startsWith(q))) return 0.8;
  return [value, ...(keywords ?? [])].join(" ").toLowerCase().includes(q) ? 0.4 : 0;
}

function Item({ children, icon, onSelect, keywords, hint }: { children: ReactNode; icon: ReactNode; onSelect: () => void; keywords?: string[]; hint?: string }) {
  return (
    <Command.Item
      onSelect={onSelect}
      keywords={keywords}
      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-2 data-[selected=true]:bg-paper data-[selected=true]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint && <span className="tnum text-xs text-faint">{hint}</span>}
    </Command.Item>
  );
}
