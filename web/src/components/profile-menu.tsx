import { IdCard, Loader2, Lock, LogOut, Trash2, X } from "lucide-react";
import { Dialog, DropdownMenu } from "radix-ui";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Code } from "@/components/bits";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteAccount, fetchProfile } from "@/lib/api";
import { errorMessage } from "@/lib/helpers";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

const itemClass =
  "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-[0.84rem] font-semibold text-foreground outline-none select-none data-[highlighted]:bg-paper-2 data-[disabled]:pointer-events-none data-[disabled]:cursor-default";

/** The circular account button at the far right of the header: details, sign out, delete account. */
export function ProfileMenu({ name, examLabel, subjectLabel }: { name: string; examLabel?: string | null; subjectLabel?: string | null }) {
  const { t, lang, user, signOut } = useApp();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  /** the menu item that opened a dialog is gone by the time it closes, so focus goes back to the button */
  const refocus = (e: Event) => {
    e.preventDefault();
    button.current?.focus();
  };

  const userId = user?.userId;
  useEffect(() => {
    if (!userId) return;
    let current = true;
    setProfile(null);
    fetchProfile()
      .then((p) => current && setProfile(p))
      .catch(() => {}); // the menu still signs out; the details say what is known
    return () => {
      current = false;
    };
  }, [userId]);

  if (!user) return null;
  const teacher = user.role === "teacher";
  const roleLabel = t(teacher ? "accRoleTeacher" : "accRoleStudent");
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => [...w][0] ?? "")
    .join("")
    .toUpperCase();
  const registered = profile?.isRegistered === true;

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const removeAccount = () =>
    run(async () => {
      await deleteAccount();
      await signOut(); // the server has ended the session; this clears the workspace and returns to /
      toast.success(t("profileDeleted"));
    });

  return (
    <>
      {/* not modal: no scroll lock, so the page behind never shifts */}
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <button
            ref={button}
            type="button"
            aria-label={t("profileMenu")}
            title={t("profileMenu")}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-[0.72rem] leading-none font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=open]:bg-primary-hover"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : initials}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            collisionPadding={12}
            className="z-50 w-[250px] rounded-[12px] border border-line-2 bg-paper-sheet p-1.5 text-foreground shadow-[var(--shadow-float)] data-[state=open]:animate-in data-[state=open]:fade-in-0"
          >
            <DropdownMenu.Label className="px-2.5 pt-1.5 pb-2">
              <span className="block truncate text-sm font-bold">{name}</span>
              <span className="block truncate text-xs font-medium text-muted-foreground">
                {[roleLabel, examLabel, subjectLabel].filter(Boolean).join(" · ")}
              </span>
            </DropdownMenu.Label>
            <DropdownMenu.Separator className="mx-1 mb-1 h-px bg-border" />
            <DropdownMenu.Item className={itemClass} onSelect={() => setDetailsOpen(true)}>
              <IdCard className="size-4 text-primary" aria-hidden="true" />
              {t("profileDetails")}
            </DropdownMenu.Item>
            <DropdownMenu.Item className={itemClass} disabled={busy} onSelect={() => void run(signOut)}>
              <LogOut className="size-4 text-primary" aria-hidden="true" />
              {t("signOutBtn")}
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="mx-1 my-1 h-px bg-border" />
            <DropdownMenu.Item
              className={cn(itemClass, registered ? "text-destructive data-[highlighted]:bg-danger-tint" : "min-h-12 text-muted-foreground")}
              disabled={busy || !registered}
              onSelect={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {t("profileDelete")}
                {profile && !registered && <span className="block text-[0.72rem] font-medium">{t("profileDemoKeep")}</span>}
              </span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <Dialog.Root open={detailsOpen} onOpenChange={setDetailsOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-chalkboard/45 backdrop-blur-[1px]" />
          <Dialog.Content
            aria-describedby={undefined}
            onCloseAutoFocus={refocus}
            data-testid="profile-details"
            className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-[14px] border border-line-2 bg-paper-sheet p-5 shadow-[var(--shadow-float)] outline-none"
          >
            <div className="flex items-center justify-between gap-3 pb-3">
              <Dialog.Title className="font-editorial text-xl font-semibold tracking-[-0.015em]">{t("profileDetails")}</Dialog.Title>
              <Dialog.Close asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t("profileClose")}>
                  <X aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </div>
            <dl className="divide-y divide-border border-y border-border text-sm">
              <Row label={t("accName")}>{name}</Row>
              <Row label={t("profileRole")}>{roleLabel}</Row>
              <Row label={t("accEmail")}>{profile ? (profile.email ?? t("profileDemo")) : "…"}</Row>
              <Row label={t("examLabel")}>{examLabel ?? "–"}</Row>
              {teacher && (
                <Row label={t("subjectLabel")}>
                  <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-teal-line bg-cobalt-tint px-2 py-0.5 text-xs font-bold text-cobalt-ink">
                    <Lock className="size-3" aria-hidden="true" />
                    {subjectLabel}
                  </span>
                </Row>
              )}
              <Row label={t("languageLabel")}>{(profile?.language ?? lang) === "bn" ? <span lang="bn">বাংলা</span> : "English"}</Row>
              {profile?.spaceId && (
                <Row label={t("profileSpace")}>
                  <Code>{profile.spaceId}</Code>
                </Row>
              )}
            </dl>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <AlertDialog open={deleteOpen} onOpenChange={(o) => !busy && setDeleteOpen(o)}>
        <AlertDialogContent onCloseAutoFocus={refocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("profileDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t(teacher ? "profileDeleteTeacher" : "profileDeleteStudent")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t("profileKeep")}</AlertDialogCancel>
            {/* a plain button: the dialog stays open while the account is being deleted */}
            <Button variant="destructive" disabled={busy} onClick={() => void removeAccount()}>
              {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
              {t("profileDelete")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
