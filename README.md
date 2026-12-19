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
- **Teachers** sign in locked to **one exam and one subject** (`403` enforced across roles, exams, and subjects), filter by chapter, inspect batch-wide misconception patterns with anonymized student reasoning quotes, click **Reopen Misconception** to override mastery, sync per-subject syllabus rules into Geniffy, query the read-only teacher **Ask অঙ্ক AI** copilot, and export or print a bilingual **Remedial Worksheet**.

## How Geniffy is used

All Geniffy SDK calls live in one server-only module, [src/memory.ts](src/memory.ts). `GENIFFY_API_KEY` stays strictly on the server and never reaches the browser bundle.

| Step | What happens | Code |
| --- | --- | --- |
| **Save** | Stores each student's literal answer and own reasoning (`role: "user"`) with `saidAt` (`+05:30`), `externalId`, and deterministic `exam`, `subject`, `chapter`, and `misconception` labels — never AI guesses. Uploads shared batch syllabus notes idempotently (`batchfile:syllabus:<exam>:<subject>:<sha256>`). | [src/memory.ts](src/memory.ts) (`remember()`, `add_batch_file()`), [src/store.ts](src/store.ts) (`writeAttempt()`) |
| **Return** | Days later (or across cold server restarts via signed `HttpOnly` cookies and disk-backed state), the student returns directly to an active trap inside their exam & subject; a **Memory Recall Active** card surfaces the exact date, days elapsed, and their own past quote. | [src/auth.ts](src/auth.ts), [src/store.ts](src/store.ts), [src/tutor.ts](src/tutor.ts) (`openTutorSession()`) |
| **Retrieve** | Calls `briefing({ cue })` on both the student's isolated space and the shared batch space, escaping delimiters inside `<memory source="student">` and `<memory source="batch">`, plus live `context()`, `memories.list()`, `sources.list()`, and `export()` in **Memory Vault** and cold-start sync. | [src/memory.ts](src/memory.ts) (`recall_with_batch()`, `what_do_you_remember()`), [src/tutor.ts](src/tutor.ts) (`getStudentMemoryInspection()`) |
| **Continue** | Tutor openers, mistake feedback, and read-only **Ask অঙ্ক AI** replies adapt without repeating already mastered traps. Two consecutive correct answers (`2/2`) trigger `memories.correct(id, note)` asynchronously so the mistake stays in history without interrupting practice; teachers can inspect class-wide gaps or reopen a concept anytime. | [src/store.ts](src/store.ts) (`pollReading()`, `runCorrection()`), [src/tutor.ts](src/tutor.ts) (`submitAttempt()`, `askTutor()`, `askTeacherTutor()`) |

- **Spaces:** One isolated Geniffy space per student (`student_<id>`) for the 15-student cohort plus one shared syllabus space (`batch_madhyamik_2026`); never mixed across students, exams, or subjects.
- **Data:** 100% synthetic student records (`15` seeded profiles via [src/seed.ts](src/seed.ts), with `arjun` starting cleanly at `0` attempts); transparent **Memory Vault** inspection & correction (`POST /api/memory/correct`); atomic **Forget Me** deletion via `client.forgetSpace("student_<id>")` (`DELETE /api/memory/me`) that never touches the batch space.
- **Additional Geniffy files:** [src/server.ts](src/server.ts) (HTTP routes & RBAC), [src/seed.ts](src/seed.ts) (idempotent cohort + syllabus seeding), and [tests/memory.test.ts](tests/memory.test.ts) (live Geniffy remember → wait → resolve → recall → correct → forget roundtrip test).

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
    TUTOR["src/tutor.ts<br/>grading · scoped sessions · teacher radar &amp; Ask"]
    CUR["src/curriculum/*<br/>4 exams · 20 subjects · 143 chapters · 75 questions"]
    STORE["src/store.ts<br/>atomic cache + background reconciler"]
    MEM["src/memory.ts<br/>ONLY geniffy importer"]
  end
  GEN[("Geniffy Cloud<br/>student_&lt;id&gt; × 15<br/>batch_madhyamik_2026")]
  PDF[("data/syllabi/*.pdf<br/>20 official extracts")]
  LLM["Gemini gemini-3.5-flash-lite / OpenAI<br/>(optional, 10 s timeout)"]
  LOCAL["Deterministic bilingual engine<br/>(fallback)"]
  DISK[("data/cohort_state.json<br/>gitignored cache")]

  UI -- "fetch, same-origin cookie" --> AUTH --> TUTOR
  TUTOR --> CUR
  TUTOR --> STORE --> MEM --> GEN
  TUTOR --> MEM
  AUTH --> PDF
  TUTOR -- "plain-text replies" --> LLM
  TUTOR -. "on error / no key" .-> LOCAL
  STORE --> DISK
```

- **Auth & isolation:** Signed `HttpOnly` cookies carry the student's exam or the teacher's single `(exam, subject)` lock against a server-side allowlist and survive server restarts.
- **Prompt safety & determinism:** Student reasoning is sanitized against `</memory>` delimiter escapes before prompt injection. Concept diagnosis and grading (`written` + A/B/C/D `MCQ`) are deterministic; optional Gemini/OpenAI only phrases replies cleanly in plain text (`অঙ্ক AI`, Unicode math), falling back seamlessly to the local bilingual engine if offline.

## Project structure

```text
.
├── README.md                    # project overview, Geniffy integration & setup
├── Dockerfile                   # container build for Bun + Vite frontend + API server
├── .dockerignore                # excludes local cache, secrets & node_modules from image
├── .env.example                 # required & optional environment variable placeholders
├── .gitignore                   # ignores .env, data/cohort_state.json, node_modules, dist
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
│   ├── store.ts                 # atomic disk cache + background extraction/correction reconciler
│   ├── tutor.ts                 # deterministic grading, memory-grounded tutor & teacher radar/Ask
│   ├── seed.ts                  # idempotent synthetic cohort + syllabus seeder
│   ├── server.ts                # Express 5 API + syllabus PDF & built SPA hosting
│   └── curriculum/              # 4 exam banks, taxonomy (143 chapters), Ask suggestions & cohort
├── web/
│   └── src/                     # React 19 + Vite + Tailwind CSS v4 frontend (Student, Teacher, Vault, Ask অঙ্ক AI)
├── public/                      # production frontend bundle served by src/server.ts
└── tests/                       # 4 suites (25 tests total): memory, tutor, teacher, inspector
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
- **Docker / cloud deployment:** Includes [Dockerfile](Dockerfile). Set `GENIFFY_API_KEY`, a 32+ character random `SESSION_SECRET`, and optionally `GEMINI_API_KEY` / `OPENAI_API_KEY` in the host environment (`NODE_ENV=production` requires `SESSION_SECRET`). On first boot without `data/cohort_state.json`, the container automatically seeds idempotently before starting `src/server.ts`.
- **Typechecks & full test suite (25 tests across 4 suites):**
  - `bun run typecheck`
  - `bun run typecheck:web`
  - `bun run test` — runs [tests/memory.test.ts](tests/memory.test.ts), [tests/tutor.test.ts](tests/tutor.test.ts), [tests/teacher.test.ts](tests/teacher.test.ts), and [tests/inspector.test.ts](tests/inspector.test.ts) (memory test 4 runs a live Geniffy roundtrip on a throwaway `selftest_*` space when `GENIFFY_API_KEY` is set, then forgets it).

Never commit `.env`. Keep `GENIFFY_API_KEY` in server code only.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, shadcn/ui (Radix UI), Motion, GSAP, Lucide, Three.js / React Three Fiber (lazy login scene), self-hosted Fontsource fonts |
| Backend | Bun (`1.4+`), TypeScript, Express 5, HMAC-SHA256 cookie auth |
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

- **All student data is synthetic:** Every profile and attempt in [src/curriculum/cohort.ts](src/curriculum/cohort.ts) is synthetic test data created for Studio1 Buildathon 2026; zero real student records are used.
- **Official documents:** Past-paper items and official syllabi in [data/syllabi/](data/syllabi/) belong to WBBSE (Madhyamik), WBCHSE (Higher Secondary), WBJEEB (WBJEE), and NTA / NMC (NEET UG), with copyright remaining with those boards/agencies.
- **Security:** `.env`, `.env.local`, and `data/cohort_state.json` are gitignored; API keys stay strictly server-side.
- **Third-party libraries:** Listed in Tech stack above plus `multer`, `dotenv`, `sonner`, `vaul`, `number-flow`, `class-variance-authority`, `clsx`, `tailwind-merge`. All remaining application code, curriculum taxonomy/variants, misconception rules, and 3D scene components are original to this project.

---

<p align="center">Built at <a href="https://www.buildathon.studio1hq.com">Buildathon 2026</a> by Studio1 · Memory by <a href="https://geniffy.com">Geniffy</a></p>
