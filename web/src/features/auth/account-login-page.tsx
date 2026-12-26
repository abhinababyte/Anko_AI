import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { Tabs } from "radix-ui";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ErrorBanner } from "@/components/bits";
import { BrandLockup } from "@/components/brand";
import { Field, TextInput } from "@/components/field-controls";
import { RouteLink } from "@/components/route-link";
import { Segmented } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { subjectName, subjectsOf } from "@/lib/curriculum";
import { errorMessage } from "@/lib/helpers";
import type { I18nKey } from "@/lib/i18n";
import type { ExamId, Lang, Role, SubjectId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";

import { ExamPills } from "./login-page";

type Tab = "signin" | "register";
type FieldName = "name" | "email" | "password" | "exam" | "subject";
type Errors = Partial<Record<FieldName | "form", I18nKey>>;

/** The server's error codes, on the field they are about. */
const SERVER_ERRORS: Record<string, [FieldName | "form", I18nKey]> = {
  invalid_name: ["name", "accErrName"],
  invalid_email: ["email", "accErrEmail"],
  invalid_password: ["password", "accErrPassword"],
  invalid_exam: ["exam", "accErrExam"],
  invalid_subject: ["subject", "accErrSubject"],
  email_taken: ["email", "accErrTaken"],
  invalid_credentials: ["form", "accErrCredentials"],
  accounts_unavailable: ["form", "accErrUnavailable"],
};

const LANGS: Array<{ value: Lang; label: string; lang?: string }> = [
  { value: "en", label: "English" },
  { value: "bn", label: "বাংলা", lang: "bn" },
];

/** /login: a student's or teacher's own account. The demo profiles stay on the home page. */
export function AccountLoginPage() {
  const { t, lang, setLang, bootstrap, signInWithPassword, register, authNotice } = useApp();
  const [tab, setTab] = useState<Tab>("signin");
  /** Create Account only: signing in takes the role from the account. */
  const [role, setRole] = useState<Role>("student");
  // email and password are shared, so switching tab after "already exists" loses nothing
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [exam, setExam] = useState<ExamId | null>(null);
  const [subject, setSubject] = useState<SubjectId | null>(null);
  const [language, setLanguage] = useState<Lang>(lang);
  const [errors, setErrors] = useState<Errors>({});
  const [otherError, setOtherError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const teacher = role === "teacher";
  const registeringTeacher = tab === "register" && teacher;

  // signing in leaves this page, and the workspace must not open part-way down
  useEffect(() => () => window.scrollTo({ top: 0, behavior: "instant" }), []);

  const clear = (field: FieldName) => {
    setErrors((e) => (e[field] || e.form ? { ...e, [field]: undefined, form: undefined } : e));
    setOtherError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found: Errors = {};
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) found.email = "accErrEmail";
    if (tab === "signin") {
      if (!password) found.password = "accErrPasswordEmpty";
    } else {
      if (name.trim().length < 2) found.name = "accErrName";
      if (password.length < 8) found.password = "accErrPassword";
      if (!exam) found.exam = "accErrExam";
      else if (teacher && !subject) found.subject = "accErrSubject";
    }
    setErrors(found);
    setOtherError(null);
    const first = (["name", "email", "password"] as const).find((f) => found[f] && (f !== "name" || tab === "register"));
    if (first) document.getElementById(`account-${first}`)?.focus();
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      if (tab === "signin") await signInWithPassword(email, password);
      else await register({ role, name, email, password, exam: exam!, ...(teacher ? { subject: subject! } : {}), language });
      // the workspace has replaced this page
    } catch (err) {
      const code = err instanceof ApiError ? (err.body as { error?: string } | null)?.error : undefined;
      const known = code ? SERVER_ERRORS[code] : undefined;
      if (known) setErrors({ [known[0]]: known[1] });
      else setOtherError(errorMessage(err));
      setBusy(false);
    }
  };

  const banner = errors.form ? t(errors.form) : otherError;
  const emailField = (
    <Field id="account-email" label={t("accEmail")} error={errors.email && t(errors.email)}>
      <TextInput
        id="account-email"
        type="email"
        inputMode="email"
        autoComplete={tab === "signin" ? "username" : "email"}
        maxLength={120}
        errorId="account-email-error"
        hasError={Boolean(errors.email)}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          clear("email");
        }}
        disabled={busy}
      />
    </Field>
  );
  const passwordField = (
    <PasswordField
      isNew={tab === "register"}
      value={password}
      error={errors.password && t(errors.password)}
      disabled={busy}
      onChange={(v) => {
        setPassword(v);
        clear("password");
      }}
    />
  );
  const submitButton = (label: I18nKey, working: I18nKey) => (
    // never shrinks on press, so a click near its edge can't miss
    <Button type="submit" className="mt-1 h-11 w-full active:scale-100" disabled={busy}>
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {t(busy ? working : label)}
      {!busy && <ArrowRight className="size-4" aria-hidden="true" />}
    </Button>
  );

  return (
    <div className="login-slate-theme relative flex min-h-dvh flex-col bg-background text-foreground">
      <div aria-hidden="true" className="math-dot-grid pointer-events-none absolute inset-0 z-0" />

      <header className="relative z-10 shrink-0 border-b border-border bg-background/92 backdrop-blur-[6px]">
        <div className="mx-auto flex h-14 w-full max-w-[1680px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
          <BrandLockup size="lg" wordmarkClassName="hidden sm:flex" />
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Segmented<Lang>
              size="sm"
              label={t("languageLabel")}
              value={lang}
              onChange={setLang}
              options={[
                { value: "en", label: "EN" },
                { value: "bn", label: "বাংলা", lang: "bn" },
              ]}
            />
            <Button asChild variant="outline" className="min-h-9 px-3 text-[0.82rem] active:scale-100">
              <RouteLink href="/">
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t("accBack")}
              </RouteLink>
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className="relative z-10 mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-4 py-7">
        <h1 className="font-editorial text-center text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.02em] text-foreground sm:text-[2.1rem]">
          {t(tab === "signin" ? "accSignInTitle" : teacher ? "accTeacherTitle" : "accRegisterTitle")}{" "}
          <em className="text-primary italic">
            {t(tab === "signin" ? "accSignInTitleEm" : teacher ? "accTeacherTitleEm" : "accRegisterTitleEm")}
          </em>
        </h1>

        <Tabs.Root
          value={tab}
          onValueChange={(v) => {
            setTab(v as Tab);
            setErrors({});
            setOtherError(null);
          }}
          className="mt-5 rounded-[16px] border border-t-2 border-border border-t-primary bg-white p-5 shadow-[0_18px_40px_-14px_rgba(18,26,43,0.22)] sm:p-6"
        >
          <Tabs.List aria-label={t("accTabs")} className="grid grid-cols-2 gap-1 rounded-[9px] border border-border bg-paper-2 p-0.5">
            {(["signin", "register"] as const).map((id) => (
              <Tabs.Trigger
                key={id}
                value={id}
                disabled={busy}
                className="min-h-9 cursor-pointer rounded-[7px] px-2 text-[0.82rem] font-bold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-[0_1px_2px_rgb(18_26_43/0.1)]"
              >
                {t(id === "signin" ? "accTabSignIn" : "accTabRegister")}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          {(banner || authNotice) && <ErrorBanner message={banner || authNotice!} className="mt-4" />}

          <Tabs.Content value="signin" className="outline-none">
            <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3.5">
              {emailField}
              {passwordField}
              {submitButton("accSignInBtn", "signingInBtn")}
            </form>
          </Tabs.Content>

          <Tabs.Content value="register" className="outline-none">
            <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3.5">
              <Choice label={t("accRole")}>
                <Segmented<Role>
                  label={t("accRole")}
                  value={role}
                  onChange={(r) => {
                    if (busy) return;
                    setRole(r);
                    setErrors({});
                    setOtherError(null);
                  }}
                  options={[
                    { value: "student", label: t("accRoleStudent") },
                    { value: "teacher", label: t("accRoleTeacher") },
                  ]}
                  className="[&>button]:flex-1"
                />
                {teacher && <p className="text-xs text-muted-foreground">{t("accTeacherNote")}</p>}
              </Choice>
              <Field id="account-name" label={t("accName")} error={errors.name && t(errors.name)}>
                <TextInput
                  id="account-name"
                  autoComplete="name"
                  maxLength={60}
                  errorId="account-name-error"
                  hasError={Boolean(errors.name)}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clear("name");
                  }}
                  disabled={busy}
                />
              </Field>
              {emailField}
              {passwordField}
              <Choice label={t("examLabel")} error={errors.exam && t(errors.exam)}>
                <ExamPills
                  value={exam}
                  onChange={(id) => {
                    if (id !== exam) setSubject(null); // a subject of the previous exam can never be submitted
                    setExam(id);
                    clear("exam");
                  }}
                  disabled={busy}
                  lang={lang}
                  name="account-exam"
                />
              </Choice>
              {teacher && (
                <Choice label={t("subjectLabel")} error={errors.subject && t(errors.subject)}>
                  {exam ? (
                    <div role="radiogroup" aria-label={t("subjectLabel")} className="flex flex-wrap gap-1.5">
                      {subjectsOf(bootstrap, exam).map((id) => (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={subject === id}
                          disabled={busy}
                          onClick={() => {
                            setSubject(id);
                            clear("subject");
                          }}
                          className={cn(
                            "min-h-8 cursor-pointer rounded-[7px] border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
                            subject === id ? "border-primary bg-primary text-white" : "border-border bg-background text-ink-2 hover:border-line-2 hover:bg-white"
                          )}
                        >
                          {subjectName(bootstrap, id, lang)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">{t("errExamRequired")}</p>
                  )}
                </Choice>
              )}
              <Choice label={t("accLanguage")}>
                <Segmented<Lang> label={t("accLanguage")} value={language} onChange={setLanguage} options={LANGS} className="self-start" />
              </Choice>
              {submitButton("accRegisterBtn", "accCreating")}
            </form>
          </Tabs.Content>
        </Tabs.Root>

        <p className="mt-4 flex items-start gap-2 px-1 text-xs leading-relaxed text-ink-2">
          <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>{t(registeringTeacher ? "accNoteTeacher" : "accNote")}</span>
        </p>
      </main>
    </div>
  );
}

/** A labelled group of buttons, laid out like a Field. */
function Choice({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-semibold tracking-[0.01em] text-ink-2">{label}</span>
      {children}
      {error && (
        <p role="alert" className="text-xs font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordField({
  isNew,
  value,
  error,
  disabled,
  onChange,
}: {
  isNew: boolean;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  const { t } = useApp();
  const [shown, setShown] = useState(false);
  return (
    <Field id="account-password" label={t("accPassword")} hint={isNew ? t("accPasswordHint") : undefined} error={error}>
      <div className="relative">
        <TextInput
          id="account-password"
          type={shown ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="off"
          spellCheck={false}
          maxLength={128}
          errorId="account-password-error"
          hasError={Boolean(error)}
          className="pr-12"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={t(shown ? "accHidePassword" : "accShowPassword")}
          aria-controls="account-password"
          disabled={disabled}
          className="absolute inset-y-1 right-1 grid w-10 cursor-pointer place-items-center rounded-[8px] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </Field>
  );
}
