# Shikkhok শিক্ষক · Adaptive Tutoring from Past Mistakes

**Studio1 Buildathon 2026 · PS-03: Adaptive Tutoring from Past Mistakes · Memory layer: [Geniffy](https://docs.geniffy.com)**

Shikkhok is a bilingual (English and বাংলা, plus Banglish reasoning) maths tutor for Madhyamik, HS and WBJEE students. It remembers *why* each student got a question wrong, in the student's own words and with the date they said it. When the student comes back days later, it targets that exact misconception. After 2 consecutive right answers it retires the mistake in memory. Teachers get a batch view grouped by **misconception, not marks**.

---

## 1. Problem and solution (PS-03)

**What fails today.**
- **No memory between sessions.** Practice apps and chatbots score answers but forget the reasoning behind them. A student who adds denominators (`1/2 + 1/3 = 2/5`) on Monday gets a random fractions question on Thursday, or a generic "find the LCM" hint they have already ignored.
- **Mastered topics keep coming back.** Nothing records that a mistake has been fixed, so the student re-drills it.
- **Teachers see the wrong signal.** They get marks, not the shared misconception behind ten different wrong answers.

**Who it helps.**
- **Students:** Madhyamik (Class X), HS and WBJEE Foundation students in West Bengal who reason in English, Bengali or Banglish. They get practice that remembers them.
- **Teachers:** a teacher with 60 students gets a ranked list of the misconceptions hurting the batch, plus a plan and a printable worksheet for tomorrow's class.

**What changes because Shikkhok remembers.**

| Step | What happens | Where in Geniffy |
| --- | --- | --- |
| **Save** | The student's literal answer and reasoning are saved with the date they said it, never an AI guess. | `memories.add({ messages: [{ role: "user" }], saidAt, labels })` |
| **Return** | Days later the session opens on the student's active trap. A "Why am I being asked this?" card shows the date, how long ago it was, and the student's own quote. | `briefing({ cue })` inside `<memory>` tags |
| **Retrieve** | The tutor's opener, feedback and free Q&A are grounded in that memory and the shared batch syllabus. | `briefing()` for the student and the batch space |
| **Retire** | After 2/2 correct follow-ups, the old memories are corrected. The mistake stops being targeted but stays in history. | `memories.correct(id, note)` |

A **Memory ON/OFF** switch shows the same tutor with and without Geniffy, so the difference is visible live.

---

## 2. Where and how Geniffy is used

All Geniffy calls live in one server module, [src/memory.ts](src/memory.ts). It is the **only** file that imports `geniffy`. `GENIFFY_API_KEY` is read only from the server environment and never reaches the browser. A test scans `web/src` and the built `public/assets` to keep it that way.

| Feature | Geniffy API | Code |
| --- | --- | --- |
| One isolated space per student, `student_<id>` | `client.space(...)` via `space_for()` | [src/memory.ts](src/memory.ts#L231) |
| Truth-only attempt saving: the student's own words as `role: "user"` messages, `saidAt` with `+05:30`, `externalId`, deterministic `labels` (question, topic, correct, misconception) | `memories.add()` via `remember()` / `buildAttemptMessage()` | [src/memory.ts](src/memory.ts#L383), [src/tutor.ts](src/tutor.ts#L772) |
| Recall before the tutor speaks; delimiter-escaped `<memory source="student">` and `<memory source="batch">` blocks | `briefing({ cue })` via `recall()` / `recall_with_batch()` | [src/memory.ts](src/memory.ts#L368), [src/tutor.ts](src/tutor.ts#L169) |
| Shared batch syllabus in `batch_madhyamik_2026` (idempotent by `externalId`) | `memories.addFile()` via `add_batch_file()` | [src/memory.ts](src/memory.ts#L763), [data/madhyamik_math_syllabus.md](data/madhyamik_math_syllabus.md) |
| Async pipeline that never blocks a request: `pending_write → reading → learned`, then after mastery `correction_pending → corrected` (or `failed`); restart-safe | `sources.wait()` / `sources.get()` + `memories.list()` + `memories.correct()` | [src/store.ts](src/store.ts#L513) (`writeAttempt`, `pollReading`, `runCorrection`), [src/memory.ts](src/memory.ts#L528) |
| Cold-start reconstruction: an empty local cache is rebuilt from Geniffy; the teacher can "Sync from Geniffy" | `sources.list()` + `memories.list()` | [src/store.ts](src/store.ts#L965) |
| **What Do You Remember?** Active vs retired memories, sources with `saidAt`, and a per-memory correct/retire | `context()`, `memories.list()`, `export()`, `sources.list()`, `memories.correct()` | [src/memory.ts](src/memory.ts#L592), [src/tutor.ts](src/tutor.ts#L1624) |
| **Forget Me**: erases one student's space and local state, never the batch space | `client.forgetSpace("student_<id>")` | [src/memory.ts](src/memory.ts#L405), [src/tutor.ts](src/tutor.ts#L1654) |
| Seeding 14 synthetic students into real spaces with past `saidAt` dates (idempotent) | `memories.add()` + `memories.addFile()` | [src/seed.ts](src/seed.ts) |
| HTTP routes (`/api/memory/*`, `/api/tutor/*`, `/api/teacher/*`) | — | [src/server.ts](src/server.ts) |
| Live roundtrip test: remember → wait → resolve → recall → correct → forget | all of the above | [tests/memory.test.ts](tests/memory.test.ts) |

**Safety rules in the code**
- Only the student's own words are saved; AI replies and Ask answers are never written.
- Student text is escaped before it goes inside `<memory>` (prompt-injection test included).
- Every Geniffy call has a timeout; failures are logged with the request ID and secrets redacted.
- The local engine keeps tutoring if Geniffy or the LLM is down.

---

## 3. Architecture

```mermaid
flowchart LR
  UI["React 19 + Vite + Tailwind<br/>web/src → built into public/"]
  subgraph Server["Bun + Express 5 · src/server.ts"]
    AUTH["HMAC-SHA256 signed HttpOnly cookie<br/>src/auth.ts (student / teacher)"]
    TUTOR["src/tutor.ts<br/>grading · sessions · teacher radar"]
    STORE["src/store.ts<br/>atomic cache + background reconciler"]
    MEM["src/memory.ts<br/>ONLY geniffy importer"]
  end
  GEN[("Geniffy Cloud<br/>student_&lt;id&gt; × 14<br/>batch_madhyamik_2026")]
  LLM["Gemini gemini-3.5-flash-lite / OpenAI<br/>(optional, 10 s timeout)"]
  LOCAL["Deterministic bilingual engine<br/>(fallback)"]
  DISK[("data/cohort_state.json<br/>gitignored cache")]

  UI -- "fetch, same-origin cookie" --> AUTH --> TUTOR
  TUTOR --> STORE --> MEM --> GEN
  TUTOR --> MEM
  TUTOR -- "plain-text replies" --> LLM
  TUTOR -. "on error / no key" .-> LOCAL
  STORE --> DISK
```

- **Identity** always comes from the verified cookie, never from the request body. Signed cookies survive server restarts.
- **Diagnosis is deterministic** (trap answers plus EN/বাংলা/Banglish reasoning keywords). The LLM only *phrases* replies, and its output is cleaned to plain text with Unicode maths (`x²`, `√3`, `30°`).

---

## 4. Setup, run and test

Requires [Bun](https://bun.sh) 1.4+.

```powershell
Copy-Item .env.example .env
```

Edit `.env`:
- `GENIFFY_API_KEY`: required for memory ([get a key](https://geniffy.com/app/keys)).
- `SESSION_SECRET`: a long random string.
- Optional: `GEMINI_API_KEY` and/or `OPENAI_API_KEY`.

```powershell
bun install
```

```powershell
bun run install:web
```

```powershell
bun run build:web
```

```powershell
bun run seed
```

```powershell
bun run start
```

Open http://localhost:3000.

- **Hot reload:** use `bun run dev` for the API. For UI work, also run `bun run dev:web` (Vite on :5173, proxying `/api` to :3000).
- **Seed:** `bun run seed` writes the synthetic cohort and uploads the syllabus. Its log reports `uploaded new` the first time and `reused existing` / `already there` afterwards. `bun run seed --reset` also realigns the local cache. Give Geniffy about a minute to extract memories; the server's reconciler moves every attempt to `learned` / `corrected` on its own.

**Checks**

```powershell
bun run typecheck
```

```powershell
bun run typecheck:web
```

```powershell
bun run test
```

`bun run test` runs 20 tests in 4 suites. The live Geniffy roundtrip (memory test 4) runs only when `GENIFFY_API_KEY` is set and uses a throwaway `selftest_*` space that it forgets afterwards.

| Suite | Covers |
| --- | --- |
| [tests/memory.test.ts](tests/memory.test.ts) | auth signing and isolation, prompt injection, atomic persistence and reconciler recovery, live Geniffy roundtrip |
| [tests/tutor.test.ts](tests/tutor.test.ts) | 5 traps × 3 variants, EN/বাংলা/Banglish diagnosis, Memory ON vs OFF, streak and mastery, read-only Ask |
| [tests/teacher.test.ts](tests/teacher.test.ts) | cohort radar, teacher reopen override, RBAC over HTTP, idempotent `addFile`, seed without a key |
| [tests/inspector.test.ts](tests/inspector.test.ts) | active/retired split, `POST /api/memory/correct`, LLM timeout fallback, Forget Me scope, plain-text LLM cleanup, no `added_at` in the UI bundle |

---

## 5. Three-minute demo script

**Before recording:** run `bun run seed` and `bun run start`, and open http://localhost:3000.
- **If you rehearsed with Arjun:** open **What Do You Remember?**, click **Forget Me (Erase Space)** and confirm. This empties only `student_arjun`, so the demo starts from a blank memory.
- **Then:** click **Reset Test Cohort** on the Student Tutor tab.

| Time | Do this | Say this |
| --- | --- | --- |
| 0:00 | **Student Tutor** tab, student **Arjun Sen**, date 2026-12-10. Point at the header pills **Geniffy Connected (in)** and **LLM: gemini**. | "Arjun is a Madhyamik student. His Geniffy space is empty." |
| 0:15 | Click **1. Fill Wrong Attempt (2/5)**. The reasoning chip *"I added the numerators 1+1=2 and the denominators 2+3=5"* is filled in. Click **Submit & Remember**. | "We save only what he said, with today's date." |
| 0:35 | Point at **Live Memory Pipeline**: `pending_write → reading → learned ✓` (about 10–15 s). | "Geniffy extracts it in the background; the request never waits." |
| 0:50 | Click **2. Return +3 Days** (date becomes 2026-12-13). The **Why am I being asked this?** card appears: *First seen 2026-12-10 · 3 days ago*, his quote, *Mastery streak 0/2*, and the line *From your Geniffy briefing*. | "Three days later the tutor opens on his exact mistake, in his own words." |
| 1:10 | Open **Inspect server system prompt & `<memory>` tags**. Flip the **Memory ON** switch to OFF: the card disappears and the tag changes to *Stateless tutor*. Flip it back ON. Optionally click **Read Aloud**. | "Same tutor, with and without memory." |
| 1:30 | Click **3. Fill Correct Reasoning** → **Submit & Remember** (streak 1/2). Repeat on the next question (streak 2/2). The ledger shows `correction_pending → corrected ✓`. | "Two right answers in a row retire the mistake with `memories.correct()`." |
| 1:55 | Press **Ctrl K** (⌘K on Mac) → type `priya` → Enter. Ask *"১/২ আর ১/৩ যোগ কীভাবে করব?"* in **Ask Tutor Anything**. Switch the header to **বাংলা**. | "Bengali and Banglish work end to end; Ask is read-only." |
| 2:15 | **Teacher Batch View**: 4 KPIs, the **Batch Misconception Radar** grouped by mistake, and a filter pill. Click a student chip to open the drill-down (a bottom sheet on mobile). Optionally click **Reopen Misconception**. Point at **Tomorrow's Remedial Class Plan** and the shared syllabus (`batch_madhyamik_2026`). Switch the worksheet to **বাংলা** and click **Print Worksheet**. | "14 synthetic students in real Geniffy spaces, grouped by misconception, not marks." |
| 2:40 | **What Do You Remember?** as Arjun: the `context()` summary, **Active Memories** vs **Mastered & Retired History**, and **Saved Sources** with dates. Click **Correct / Retire** on one memory, then **Forget Me (Erase Space)** → **Keep memory** (cancel). | "Students can see, correct and erase what the tutor remembers." |

---

## 6. Rulebook and third-party disclosures

- **All data is synthetic.** The 14 students and every attempt in [src/data.ts](src/data.ts) are test data generated for this buildathon; no real student data is used. The syllabus notes in [data/madhyamik_math_syllabus.md](data/madhyamik_math_syllabus.md) were written for this project.
- **No secrets in the repo.**
  - **Gitignored:** `.env`, `.env.local`, `data/cohort_state.json`, `node_modules/`, `dist/` and `*.log`.
  - **Template only:** `.env.example` holds placeholders.
  - **Browser:** API keys never reach the browser.
- **Open-source and third-party software used:**

| Area | Packages / services |
| --- | --- |
| Runtime and server | [Bun](https://bun.sh), TypeScript, [Express 5](https://expressjs.com), multer, dotenv |
| Memory | [Geniffy SDK](https://docs.geniffy.com) (`geniffy` 0.8) and Geniffy Cloud |
| Optional LLMs | Google Gemini API (`gemini-3.5-flash-lite`), OpenAI API (`gpt-4o-mini`) |
| Frontend | [React 19](https://react.dev), [Vite 8](https://vite.dev), [Tailwind CSS 4](https://tailwindcss.com) |
| UI components | [shadcn/ui](https://ui.shadcn.com) (generated into `web/src/components/ui`) on [Radix UI](https://www.radix-ui.com), class-variance-authority, clsx, tailwind-merge |
| Interaction | [Motion](https://motion.dev) (`motion/react`), [Sonner](https://sonner.emilkowal.ski), [Vaul](https://vaul.emilkowal.ski), [cmdk](https://cmdk.paco.me), [NumberFlow](https://number-flow.barvian.me), [Lucide](https://lucide.dev) icons |
| Fonts (self-hosted) | [Fontsource](https://fontsource.org): Plus Jakarta Sans, Noto Sans Bengali, JetBrains Mono |
| Testing and audit | Node `assert`; `playwright-core` was used locally for the visual audit and is not a project dependency |

The border-beam on the evidence card is our own hand-written component, following the Magic UI pattern. All other code is original to this project.
