<p align="center">
  <img src="https://www.buildathon.studio1hq.com/brand-kit/readme-banner.jpg" alt="Buildathon 2026 by Studio1" width="100%" />
</p>

<p align="center">
  <img src="web/src/assets/anko-ai-logo.jpg" alt="অঙ্ক AI (Anko AI) Logo" width="160" />
</p>

<h1 align="center">অঙ্ক AI (Anko AI)</h1>

<p align="center">Bilingual (English, বাংলা &amp; Banglish) adaptive exam tutor across Madhyamik, HS Science, WBJEE &amp; NEET that remembers <em>why</em> each student got a question wrong and retires the mistake after 2 consecutive solves.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Buildathon-2026-2f8cff?style=flat-square" alt="Buildathon 2026" />
  <img src="https://img.shields.io/badge/Problem%20statement-PS--03-f26a1b?style=flat-square" alt="Problem statement PS-03" />
  <img src="https://img.shields.io/badge/Memory-Geniffy-17b26a?style=flat-square" alt="Built with Geniffy" />
  <img src="https://img.shields.io/badge/Team-TensorForge-16213A?style=flat-square" alt="Team TensorForge" />
</p>

<p align="center">
  <a href="#demo">Demo</a> ·
  <a href="#the-problem">Problem</a> ·
  <a href="#how-geniffy-is-used">Geniffy</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="#team">Team</a>
</p>

---

## Demo

| | |
| --- | --- |
| Demo Video | https://youtu.be/HtKgNoy3PuE |
| Live app | https://ankoai.hillshield.in |
| PPT | [docs/slides.pdf](docs/slides.pdf) |
| Problem statement | PS-03 · Adaptive Tutoring from Past Mistakes ([all statements](https://www.buildathon.studio1hq.com/problem-statements)) |

## The problem

Practice apps and generic chatbots score right or wrong answers, then immediately forget *why* the student slipped. A student who adds denominators (`1/2 + 1/3 = 2/5`) on Monday, or mistakes RMS voltage for peak AC voltage (`220 V`), receives unrelated questions or repeats a generic hint days later — while mastered concepts keep returning forever. Meanwhile, teachers receive raw marks instead of seeing the shared misconception slowing down the batch.

## What we built

**অঙ্ক AI** ("Anko AI") is a role-isolated adaptive learning platform covering **4 exams and 20 subject tracks** (**143 official chapters**, **25 misconception traps × 3 variants = 75 questions** grounded in WBBSE Madhyamik, WBCHSE HS Science, WBJEE, and NEET UG papers and syllabi):

| Exam | Scope | Subjects Covered |
| --- | --- | --- |
| Madhyamik (WBBSE) | Class X only | Mathematics, Physical Science, Life Science, Bengali, English, History, Geography |
| HS Science (WBCHSE) | Class XII only (Semester III + IV) | Mathematics, Physics, Chemistry, Biology, Computer Science, Bengali, English |
| WBJEE | Class XI + XII | Mathematics, Physics, Chemistry |
| NEET UG | Class XI + XII | Biology, Physics, Chemistry |

- **Students** sign in to their exam, switch across its subjects in the sidebar, pick any chapter (or **Auto** to target an active mistake), answer clickable MCQs or written questions with reasoning in English, বাংলা, or Banglish, toggle **Memory On / Off**, ask doubts in the read-only **Ask অঙ্ক AI** chatbot, view or open official per-subject syllabus PDFs, inspect or retire memories in **Memory Vault**, and erase all personal memory with **Forget Me**.
- **Teachers** sign in locked to **one exam and one subject** (`403` enforced across roles, exams, and subjects), filter by chapter, inspect batch-wide misconception patterns with each student's own reasoning quoted beside their name, click **Reopen Misconception** to override mastery, sync per-subject syllabus rules into Geniffy, query the read-only teacher **Ask অঙ্ক AI** copilot, and export or print a bilingual **Remedial Worksheet**.

### Proof that memory matters

- **Compare OFF vs. ON:** opens the tutor twice on the same scope, once stateless and once with memory, side by side ([compare-memory-dialog.tsx](web/src/features/student/compare-memory-dialog.tsx)). It is read-only and saves nothing.
- **Animated explainer on the home page:** a `With Geniffy / Without Memory` Trace Card walks one mistake through saved, recalled, and retired, in step with a 3D polyhedron ([memory-trace-card.tsx](web/src/features/auth/memory-trace-card.tsx), [memory-polyhedron.tsx](web/src/features/auth/memory-polyhedron.tsx)).

### Memory Vault, in three tabs

- **Memories:** every active and retired memory in the student's own space.
  - **Clash Resolver** floats the memories Geniffy itself marks `clash` / `conflicted` to the top, and the student settles them with a real `memories.correct()`.
  - **View History** reads the versions Geniffy links to a memory through `memories.get(id)`, labelled from their real status.
- **Journey Timeline:** attempts, confident blind spots, relapses, and teacher reopens in time order, each with its own icon shape ([src/journey.ts](src/journey.ts)).
- **Ask & Provenance:** a plain-language, read-only question to the student's own space ([memory-query.tsx](web/src/features/student/memory-query.tsx)).
- A footer shows live telemetry from the server's Geniffy client: `space`, `region`, `remote calls`, and `last latency`.

### Forgetting curve and Mini-Mock

- **Computed retention:** each mastered trap gets an Ebbinghaus-style estimate from its last correct solve, `I'm sure / Not sure` ratings, and relapses ([src/retention.ts](src/retention.ts)). **This is our own calculation. Geniffy has no expiry or decay.**
- **Time travel:** changing the `Session Date` recomputes every meter for that day.
- **5-question adaptive Mini-Mock:** blind spots and active traps come first, then fading mastered traps with a `Needs refresh` label, then new syllabus items. It ends with a scorecard and a **3-Day Revision Plan** built from the answers ([mini-mock-panel.tsx](web/src/features/student/mini-mock-panel.tsx)).

### Voice, addresses, and accounts

- **Voice input** in English, বাংলা, and Banglish modes for reasoning, **Ask অঙ্ক AI**, and the Mini-Mock, using the browser's own Web Speech API where it is supported ([voice-mic-button.tsx](web/src/components/voice-mic-button.tsx)).
- **Separate addresses:** `/`, `/login`, `/student/<exam>/<subject>`, and `/teacher/<exam>/<subject>` on the native History API, with no router package ([routes.ts](web/src/lib/routes.ts)). An address never grants access; the signed cookie decides.
- **Student and teacher accounts** at `/login`: registration and sign-in with Argon2id password hashes (`Bun.password`). A student gets their own `student_u_<id>` Geniffy space; a teacher is locked to the exam and subject they chose and sees that exam's demo class ([src/accounts.ts](src/accounts.ts), [account-login-page.tsx](web/src/features/auth/account-login-page.tsx)). The 1-click demo profiles stay on `/`.
- **Doubt Solve:** a student sends typed text or a photo to teachers of the same exam and subject, and gets a typed or photo solution back. Every other student and teacher gets `403`, photos included ([src/doubts.ts](src/doubts.ts)).
- **Account menu:** profile details, sign out, and Delete Account, which erases a registered student's account, doubts, photos, learning record, and Geniffy space. The shared demo profiles can't be deleted.
- **Honest limit:** accounts and doubts live in local files (`data/users.json`, `data/doubts.json`, `data/doubt-uploads/`). That is demo-grade persistence: a redeploy without a mounted volume erases them, and there is no password reset, email verification, or sign-in rate limit yet.

### Teacher cockpit

- **Inspect Top At-Risk Student** opens the student who needs help most; the **Student Drill-Down** stays in place, with the exam-scoped **Subject Syllabus** right below it.
- **Class Prep** has two tabs: a **4-Step Plan** and a **Printable Worksheet** in English or বাংলা that prints alone at full page width.
- The whole teacher view is available in বাংলা.

## How Geniffy is used

All Geniffy SDK calls live in one server-only module, [src/memory.ts](src/memory.ts). `GENIFFY_API_KEY` stays strictly on the server and never reaches the browser bundle.

| Step | What happens | Code |
| --- | --- | --- |
| **Save** | Stores each student's literal answer and own reasoning (`role: "user"`) with `saidAt` (`+05:30`), `externalId`, and deterministic `exam`, `subject`, `chapter`, and `misconception` labels — never AI guesses. Uploads shared batch syllabus notes idempotently (`batchfile:syllabus:<exam>:<subject>:<sha256>`). | [src/memory.ts](src/memory.ts) (`remember()`, `add_batch_file()`), [src/store.ts](src/store.ts) (`writeAttempt()`) |
| **Return** | Days later (or across cold server restarts via signed `HttpOnly` cookies and disk-backed state), the student returns directly to an active trap inside their exam & subject; a **Memory Recall Active** card surfaces the exact date, days elapsed, and their own past quote. | [src/auth.ts](src/auth.ts), [src/store.ts](src/store.ts), [src/tutor.ts](src/tutor.ts) (`openTutorSession()`) |
| **Retrieve** | Calls `briefing({ cue })` on both the student's isolated space and the shared batch space, escaping delimiters so nothing recalled can close the prompt's `<memory>` block. **Memory Vault** adds live `context()`, `memories.list()`, `sources.list()`, and `export()`; cold-start sync rebuilds a student from their memories and sources. | [src/memory.ts](src/memory.ts) (`recall_with_batch()`, `what_do_you_remember()`), [src/tutor.ts](src/tutor.ts) (`getStudentMemoryInspection()`) |
| **Ask** | `POST /api/memory/query` sends a student's own question to `context()` and `briefing()` in their space and returns the measured latency. Read-only. | [src/memory.ts](src/memory.ts) (`query_student_memory()`), [src/server.ts](src/server.ts) |
| **Trace & resolve** | `GET /api/memory/:id/history` calls `memories.get(id)` for a memory and its linked versions. Memories with status `clash` or `conflicted` are flagged, and `POST /api/memory/correct` settles one with `memories.correct(id, text)`. | [src/memory.ts](src/memory.ts) (`getMemoryHistory()`, `isClashMemory()`, `correct_single_memory()`), [memory-vault-sheet.tsx](web/src/features/student/memory-vault-sheet.tsx) |
| **Continue** | Tutor openers, mistake feedback, and read-only **Ask অঙ্ক AI** replies adapt without repeating already mastered traps. Two consecutive correct answers (`2/2`) trigger `memories.correct(id, note)` asynchronously so the mistake stays in history without interrupting practice; teachers can inspect class-wide gaps or reopen a concept anytime. | [src/store.ts](src/store.ts) (`pollReading()`, `runCorrection()`), [src/tutor.ts](src/tutor.ts) (`submitAttempt()`, `askTutor()`, `askTeacherTutor()`) |

- **Spaces:** One isolated Geniffy space per student: `student_<id>` for the 15 demo students and `student_u_<id>` for each registered account, plus one shared syllabus space (`batch_madhyamik_2026`). Student routes open only the signed-in student's own space and that shared, read-only-to-students syllabus space.
- **Data:** All `15` demo profiles are synthetic (seeded via [src/seed.ts](src/seed.ts), with `arjun` starting cleanly at `0` attempts); transparent **Memory Vault** inspection & correction (`POST /api/memory/correct`); atomic **Forget Me** deletion via `client.forgetSpace("student_<id>")` (`DELETE /api/memory/me`) that never touches the batch space or, for a registered student, their login.
- **Built on top of what Geniffy returns:** [src/journey.ts](src/journey.ts) (confidence flags and relapses, replayed from real attempts), [src/retention.ts](src/retention.ts) (our retention estimate), and [src/humanize.ts](src/humanize.ts) (turns internal ids into readable topic names in text shown or prompted; saved memories are never rewritten).
- **Additional Geniffy files:** [src/server.ts](src/server.ts) (HTTP routes & RBAC), [src/accounts.ts](src/accounts.ts) (which registered student a space belongs to), [src/seed.ts](src/seed.ts) (idempotent cohort + syllabus seeding), and [tests/memory.test.ts](tests/memory.test.ts) (live Geniffy remember → wait → resolve → recall → correct → forget roundtrip test).

## Impact

- **Eliminates silent repeat mistakes:** Traps surface across sessions (`2/2` consecutive independent solves required to retire) instead of getting buried in single-session scores.
- **Zero wasted drill on mastered skills:** Retired misconceptions are removed from active targeting while remaining auditable in history.
- **Misconception-first classroom prep:** Teachers immediately identify shared conceptual blockers per chapter across a batch and generate bilingual remedial plans and printable worksheets in one click.
- **Non-blocking responsiveness:** Async background polling (`pending_write → reading → learned → correction_pending → corrected`) keeps tutor interactions instant while Geniffy extracts and retires memories in the background.

## How it works

```mermaid
flowchart LR
  UI["React 19 + Vite + Tailwind<br/>web/src → built into public/"]
  subgraph Server["Bun + Express 5 · src/server.ts"]
    AUTH["HMAC-SHA256 signed HttpOnly cookie<br/>src/auth.ts · student: exam · teacher: exam + one subject"]
    ACC["src/accounts.ts<br/>registered accounts · Argon2id"]
    TUTOR["src/tutor.ts<br/>grading · scoped sessions · teacher radar &amp; Ask"]
    CUR["src/curriculum/*<br/>4 exams · 20 subjects · 143 chapters · 75 questions"]
    STORE["src/store.ts<br/>atomic cache + background reconciler"]
    MEM["src/memory.ts<br/>ONLY geniffy importer"]
  end
  GEN[("Geniffy Cloud<br/>student_&lt;id&gt; × 15 demo<br/>student_u_&lt;id&gt; per student account<br/>batch_madhyamik_2026")]
  PDF[("data/syllabi/*.pdf<br/>20 official extracts")]
  LLM["Gemini gemini-3.5-flash-lite / OpenAI<br/>(optional, 10 s timeout)"]
  LOCAL["Deterministic bilingual engine<br/>(fallback)"]
  DISK[("data/cohort_state.json<br/>gitignored cache")]
  USERS[("data/users.json<br/>gitignored accounts")]

  UI -- "fetch, same-origin cookie" --> AUTH --> TUTOR
  TUTOR --> CUR
  TUTOR --> STORE --> MEM --> GEN
  TUTOR --> MEM
  AUTH --> PDF
  TUTOR -- "plain-text replies" --> LLM
  TUTOR -. "on error / no key" .-> LOCAL
  STORE --> DISK
  AUTH --> ACC --> USERS
```

- **Auth & isolation:** Signed `HttpOnly` cookies carry the student's exam or the teacher's single `(exam, subject)` lock against a server-side allowlist (demo students and teachers) or an existing registered account, and survive server restarts. A registered teacher's lock is stored with the account, so every other exam or subject answers `403`.
- **What the browser is sent:** the public `/api/bootstrap` lists questions as `{ id, topic }` only, and a Mini-Mock sends no answers until it is submitted. Single-question practice does include its own question's answer, because the scripted Demo Tour buttons fill it in; grading always happens on the server.
- **Prompt safety & determinism:** Student reasoning is sanitized against `</memory>` delimiter escapes before prompt injection. Concept diagnosis and grading (`written` + A/B/C/D `MCQ`) are deterministic; optional Gemini/OpenAI only phrases replies cleanly in plain text (`অঙ্ক AI`, Unicode math), falling back seamlessly to the local bilingual engine if offline.

## Project structure

```text
.
├── README.md                    # project overview, Geniffy integration & setup
├── Dockerfile                   # container build for Bun + Vite frontend + API server
├── .dockerignore                # excludes local cache, secrets & node_modules from image
├── .env.example                 # required & optional environment variable placeholders
├── .gitignore                   # ignores .env, data/cohort_state.json, data/users.json, node_modules, dist
├── package.json                 # Bun scripts & backend dependencies
├── docs/
│   └── slides.pdf               # Buildathon 2026 final presentation deck (7 slides)
├── data/
│   ├── madhyamik_math_syllabus.md
│   ├── anko_multi_exam_syllabus.md
│   └── syllabi/                 # 20 clean per-subject official syllabus PDF extracts
├── scripts/
│   └── build-syllabi.ts         # deterministic pdf-lib syllabus extractor & Markdown generator
├── src/
│   ├── memory.ts                # ONLY file importing geniffy SDK
│   ├── auth.ts                  # HMAC-SHA256 signed HttpOnly cookie sessions & RBAC
│   ├── doubts.ts                # student → teacher doubts and private photos, scoped to one exam + subject
│   ├── accounts.ts              # registered student and teacher accounts (Argon2id hashes in data/users.json)
│   ├── store.ts                 # atomic disk cache + background extraction/correction reconciler
│   ├── tutor.ts                 # deterministic grading, memory-grounded tutor, Mini-Mock & teacher radar/Ask
│   ├── journey.ts               # attempts, blind spots & relapses replayed into a timeline
│   ├── retention.ts             # computed forgetting curve for mastered traps
│   ├── humanize.ts              # internal ids → readable names in shown or prompted text
│   ├── data.ts                  # one import point for the curriculum
│   ├── seed.ts                  # idempotent synthetic cohort + syllabus seeder
│   ├── server.ts                # Express 5 API + syllabus PDF & built SPA hosting
│   └── curriculum/              # 4 exam banks, taxonomy (143 chapters), Ask suggestions & cohort
├── web/
│   └── src/                     # React 19 + Vite + Tailwind CSS v4 frontend
│       ├── App.tsx              # picks home, /login, student or teacher view
│       ├── state/app-state.tsx  # session, language, session date & address sync
│       ├── lib/                 # API client, routes, EN/বাংলা strings, types
│       ├── components/          # Ask অঙ্ক AI, voice input, retention meter, journey timeline, UI kit
│       └── features/
│           ├── auth/            # home page, Trace Card, polyhedron, /login account page
│           ├── student/         # practice sheet, memory rail, Memory Vault, Mini-Mock, OFF/ON compare
│           └── teacher/         # radar, drill-down, Class Prep, syllabus, worksheet
├── public/                      # production frontend bundle served by src/server.ts
└── tests/                       # 6 suites (56 tests): memory, tutor, teacher, inspector, auth-accounts, doubts
```

## Run it locally

Requires [Bun](https://bun.sh) 1.4+.

```bash
git clone https://github.com/abhinababyte/Anko_AI.git
cd Anko_AI
cp .env.example .env    # add GENIFFY_API_KEY, SESSION_SECRET, and optional GEMINI_API_KEY / OPENAI_API_KEY
bun install
bun run install:web
bun run build:web
bun run seed
bun run start
```

Open `http://localhost:3000`.

- **Hot reload:** `bun run dev` (API) and `bun run dev:web` (Vite on `:5173`, proxying `/api` to `:3000`).
- **Docker / cloud deployment:** Includes [Dockerfile](Dockerfile). Set `GENIFFY_API_KEY`, a 32+ character random `SESSION_SECRET`, and optionally `GEMINI_API_KEY` / `OPENAI_API_KEY` in the host environment (`NODE_ENV=production` requires `SESSION_SECRET`). On first boot without `data/cohort_state.json`, the container automatically seeds idempotently before starting `src/server.ts`. Mount a volume for registered accounts and point `ANKO_USERS_FILE` at it (default `data/users.json`) if they must survive a redeploy; `ANKO_DOUBTS_FILE` and `ANKO_DOUBT_UPLOADS_DIR` do the same for doubts.
- **Typechecks & full test suite (56 tests across 6 suites):**
  - `bun run typecheck`
  - `bun run typecheck:web`
  - `bun run test` — runs [tests/memory.test.ts](tests/memory.test.ts), [tests/tutor.test.ts](tests/tutor.test.ts), [tests/teacher.test.ts](tests/teacher.test.ts), [tests/inspector.test.ts](tests/inspector.test.ts), [tests/auth-accounts.test.ts](tests/auth-accounts.test.ts), and [tests/doubts.test.ts](tests/doubts.test.ts) (memory test 4 runs a live Geniffy roundtrip on a throwaway `selftest_*` space when `GENIFFY_API_KEY` is set, then forgets it).

Never commit `.env`. Keep `GENIFFY_API_KEY` in server code only.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, shadcn/ui (Radix UI), Motion, GSAP, Lucide, Three.js / React Three Fiber (lazy login scene), self-hosted Fontsource fonts |
| Backend | Bun (`1.4+`), TypeScript, Express 5, HMAC-SHA256 cookie auth, Argon2id password hashing (`Bun.password`) |
| AI model | Optional Google Gemini (`gemini-3.5-flash-lite`) / OpenAI (`gpt-4o-mini`) phrasing with deterministic bilingual fallback |
| Memory | [Geniffy](https://docs.geniffy.com) SDK (`geniffy` 0.8) |
| PDF tooling | `pdf-lib` (`scripts/build-syllabi.ts`) |

## Team

**Team Name:** **TensorForge**

| Name | Role | GitHub |
| --- | --- | --- |
| Abhinaba Mandal | Full-Stack, Curriculum & Geniffy Integration | [@abhinababyte](https://github.com/abhinababyte) |
| Srija Ray | Frontend UI & Design System | [@coderranger2](https://github.com/coderranger2) |

## Submission checklist

- [x] The demo shows save, return, retrieve and continue
- [x] Geniffy is used in the core flow, with links to the files above
- [x] The 3-minute video and the slides (`docs/slides.pdf`) are linked
- [x] `.env.example` is included and no keys are committed
- [x] The developer feedback form is submitted

## Rulebook & third-party disclosures

- **All demo student data is synthetic:** Every profile and attempt in [src/curriculum/cohort.ts](src/curriculum/cohort.ts) is synthetic test data created for Studio1 Buildathon 2026; zero real student records are used. Anyone who registers at `/login` adds their own name, email, and answers.
- **Official documents:** Past-paper items and official syllabi in [data/syllabi/](data/syllabi/) belong to WBBSE (Madhyamik), WBCHSE (Higher Secondary), WBJEEB (WBJEE), and NTA / NMC (NEET UG), with copyright remaining with those boards/agencies.
- **Security:** `.env`, `.env.local`, `data/cohort_state.json`, and `data/users.json` are gitignored, and the secrets and both data files are also kept out of the Docker image; API keys stay strictly server-side.
- **Voice input:** speech is transcribed by the browser's own speech service, which may process audio online; the app receives only the text.
- **Third-party libraries:** Listed in Tech stack above plus `multer`, `dotenv`, `sonner`, `vaul`, `number-flow`, `class-variance-authority`, `clsx`, `tailwind-merge`. All remaining application code, curriculum taxonomy/variants, misconception rules, and 3D scene components are original to this project.

---

<p align="center">Built at <a href="https://www.buildathon.studio1hq.com">Buildathon 2026</a> by Studio1 · Memory by <a href="https://geniffy.com">Geniffy</a></p>
