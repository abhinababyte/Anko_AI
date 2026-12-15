import { Command } from "cmdk";
import { BookOpen, Brain, Database, Languages, LogOut, Search, ShieldCheck, UserRound } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/helpers";
import { useApp } from "@/state/app-state";

/** Role-aware ⌘K / Ctrl+K quick actions palette. */
export function CommandPalette() {
  const app = useApp();
  const { paletteOpen, setPaletteOpen, bootstrap, user } = app;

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

  const run = (fn: () => unknown) => {
    setPaletteOpen(false);
    void Promise.resolve(fn()).catch((err) => {
      toast.error("Action failed", { description: errorMessage(err) });
    });
  };

  return (
    <Command.Dialog
      open={paletteOpen}
      onOpenChange={setPaletteOpen}
      label="Quick actions"
      filter={paletteFilter}
      overlayClassName="fixed inset-0 z-50 bg-chalkboard/35 backdrop-blur-[2px] data-[state=open]:animate-in"
      contentClassName="fixed top-[14vh] left-1/2 z-50 w-[min(560px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-[14px] border border-line-2 bg-paper-sheet shadow-[var(--shadow-float)]"
    >
      <div className="flex items-center gap-2 border-b px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <Command.Input
          autoFocus
          placeholder={
            !user
              ? "Sign in as a student or teacher, or switch language…"
              : user.role === "teacher"
                ? "Jump to a student drill-down, filter misconception, or sign out…"
                : "Switch topic, toggle memory or language, open Memory Vault…"
          }
          className="h-12 w-full bg-transparent text-[0.95rem] outline-none placeholder:text-faint"
        />
      </div>

      <Command.List className="max-h-[min(420px,60vh)] overflow-auto overscroll-contain p-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[0.68rem] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted-foreground">No matches.</Command.Empty>

        <Command.Group heading="Workspace">
          <Item
            icon={<Languages />}
            keywords={["bangla", "bengali", "language", "english"]}
            onSelect={() => run(() => app.setLang(app.lang === "en" ? "bn" : "en"))}
          >
            {app.lang === "en" ? "Switch UI to বাংলা" : "Switch UI to English"}
          </Item>

          {user?.role === "student" && (
            <>
              <Item
                icon={<Brain />}
                keywords={["memory", "on", "off", "compare", "stateless"]}
                onSelect={() => run(() => app.setMemoryEnabled(!app.memoryEnabled))}
              >
                {app.memoryEnabled ? "Turn Memory OFF (stateless comparison)" : "Turn Memory ON"}
              </Item>
              <Item
                icon={<Database />}
                keywords={["inspect", "forget", "correct", "vault", "privacy"]}
                onSelect={() => run(() => app.setMemoryVaultOpen(true))}
              >
                Open Memory Vault &amp; Forget Me
              </Item>
            </>
          )}

          {user && (
            <Item
              icon={<LogOut />}
              keywords={["logout", "sign out", "switch role", "account"]}
              onSelect={() => run(() => app.signOut())}
            >
              Sign Out / Switch Role
            </Item>
          )}
        </Command.Group>

        {user?.role === "student" && (
          <Command.Group heading="Topics">
            {["auto", ...(bootstrap?.topics ?? [])].map((tp) => (
              <Item
                key={tp}
                icon={<BookOpen />}
                keywords={["topic", "practice"]}
                onSelect={() => run(() => app.setTopic(tp))}
              >
                {tp === "auto" ? "Auto (target active misconception)" : tp}
              </Item>
            ))}
          </Command.Group>
        )}

        {user?.role === "teacher" && (
          <>
            <Command.Group heading="Filter Misconception">
              <Item icon={<BookOpen />} onSelect={() => run(() => app.setTeacherFilter("all"))}>
                Show All Misconceptions
              </Item>
              {Object.values(bootstrap?.misconceptions ?? {}).map((m) => (
                <Item
                  key={m.id}
                  icon={<BookOpen />}
                  keywords={[m.topic, m.id]}
                  onSelect={() => run(() => app.setTeacherFilter(m.id))}
                >
                  {app.lang === "bn" ? m.titleBn : m.titleEn}
                </Item>
              ))}
            </Command.Group>
            <Command.Group heading="Inspect Student Drill-down">
              {(bootstrap?.students ?? []).map((s) => (
                <Item
                  key={s.id}
                  icon={<UserRound />}
                  keywords={[s.id, s.exam]}
                  hint={`${s.activeMisconceptions} active · ${s.masteredMisconceptions} mastered`}
                  onSelect={() => run(() => app.setTeacherDrillId(s.id))}
                >
                  {s.name}
                </Item>
              ))}
            </Command.Group>
          </>
        )}

        {!user && (
          <>
            <Command.Group heading="Teacher Sign-In">
              <Item
                icon={<ShieldCheck />}
                keywords={["teacher", "educator", "batch"]}
                onSelect={() => run(() => app.signIn("teacher"))}
              >
                Batch Teacher (teacher)
              </Item>
            </Command.Group>
            <Command.Group heading="Student Sign-In">
              {(bootstrap?.students ?? []).map((s) => (
                <Item
                  key={s.id}
                  icon={<UserRound />}
                  keywords={[s.id, s.exam]}
                  hint={`${s.activeMisconceptions} active · ${s.masteredMisconceptions} mastered`}
                  onSelect={() => run(() => app.signIn(s.id))}
                >
                  {s.name}
                </Item>
              ))}
            </Command.Group>
          </>
        )}
      </Command.List>
    </Command.Dialog>
  );
}

/** Word-prefix matching so "priya" finds Priya cleanly. */
function paletteFilter(value: string, search: string, keywords?: string[]): number {
  const q = search.trim().toLowerCase();
  if (!q) return 1;
  const words = [value, ...(keywords ?? [])].join(" ").toLowerCase().split(/[^\p{L}\p{N}]+/u);
  if (words.some((w) => w === q)) return 1;
  if (words.some((w) => w.startsWith(q))) return 0.8;
  return [value, ...(keywords ?? [])].join(" ").toLowerCase().includes(q) ? 0.4 : 0;
}

function Item({
  children,
  icon,
  onSelect,
  keywords,
  hint,
}: {
  children: ReactNode;
  icon: ReactNode;
  onSelect: () => void;
  keywords?: string[];
  hint?: string;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      keywords={keywords}
      className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-2 data-[selected=true]:bg-paper data-[selected=true]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint && <span className="tnum text-xs text-faint">{hint}</span>}
    </Command.Item>
  );
}
