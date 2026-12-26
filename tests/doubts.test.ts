/**
 * Doubt Solve and Delete Account tests: who can see, answer and erase what.
 * Run with: bun run tests/doubts.test.ts
 * Offline: no Geniffy or LLM key. Doubts, photos, accounts and learning state live in a temp folder, never in data/.
 */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const tmpRoot = mkdtempSync(join(tmpdir(), "anko-doubts-"));
const USERS = join(tmpRoot, "users.json");
const DOUBTS = join(tmpRoot, "doubts.json");
const UPLOADS = join(tmpRoot, "doubt-uploads");
process.env.ANKO_USERS_FILE = USERS; // before the server is imported
for (const key of ["GENIFFY_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY"]) process.env[key] = "";
process.env.SESSION_SECRET ??= "test-secret-0123456789abcdef0123456789abcdef";

const REAL_FILES = ["data/users.json", "data/cohort_state.json", "data/doubts.json"];
const realState = () => [...REAL_FILES.map((f) => (existsSync(f) ? readFileSync(f, "utf8") : null)), existsSync("data/doubt-uploads") ? readdirSync("data/doubt-uploads").length : null];
const realBefore = realState();

const tutor = await import("../src/tutor.js");
const { DoubtStore } = await import("../src/doubts.js");
const { CohortStore } = await import("../src/store.js");
const { createApp } = await import("../src/server.js");
for (const key of ["GENIFFY_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY"]) process.env[key] = ""; // dotenv ran with the server import

let failed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  const t0 = Date.now();
  try {
    await fn();
    console.log(`  PASS (${Date.now() - t0}ms) - ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL - ${name}\n`, err);
  }
}

console.log("অঙ্ক AI doubt tests");

const store = new CohortStore({ file: join(tmpRoot, "cohort_state.json"), reconcileIntervalMs: 60_000 });
await store.load();
await tutor.resetDemoCohort(store);
/** what would be saved to the student's own memory space; it always fails, as if Geniffy were offline */
const remembered: string[] = [];
const remember = async (d: { studentId: string; questionText: string }) => {
  remembered.push(`${d.studentId}: ${d.questionText}`);
  throw new Error("offline");
};
const realWarn = console.warn;
console.warn = () => {};
const server = createApp(store, { doubts: { file: DOUBTS, uploadsDir: UPLOADS, remember } }).listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

const call = async (method: string, path: string, cookie = "", body?: unknown) => {
  const form = body instanceof FormData;
  const r = await fetch(`${base}${path}`, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...(form || body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: form ? body : JSON.stringify(body) }),
  });
  const setCookie = r.headers.get("set-cookie") ?? "";
  const bytes = Buffer.from(await r.arrayBuffer());
  const json = r.headers.get("content-type")?.includes("json") ? JSON.parse(bytes.toString()) : null;
  return { status: r.status, json: json as any, bytes, headers: r.headers, setCookie, cookie: setCookie.split(";")[0]! };
};
const demo = async (userId: string, exam: string, subject?: string) => {
  const r = await call("POST", "/api/auth/login", "", { userId, exam, subject });
  assert.equal(r.status, 200);
  return r.cookie;
};
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const form = (fields: Record<string, string>, image?: Buffer, type = "image/png", filename = "photo.png") => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  if (image) f.append("image", new Blob([new Uint8Array(image)], { type }), filename);
  return f;
};
const photos = () => (existsSync(UPLOADS) ? readdirSync(UPLOADS) : []);

const rohan = await demo("rohan", "madhyamik"); // student A
const ananya = await demo("ananya", "madhyamik"); // student B, same exam
const tanisha = await demo("tanisha", "wbjee"); // another exam
const mathsTeacher = await demo("anirban", "madhyamik", "mathematics");
const englishTeacher = await demo("mousumi", "madhyamik", "english");
const physicsTeacher = await demo("subhajit", "wbjee", "physics");
let doubtId = "";

await test("1. a student's text and photo are saved under the cookie's identity, whatever the request claims", async () => {
  const claims = { subject: "mathematics", questionText: "  Why is √x² not x?  ", exam: "neet", studentId: "ananya", studentName: "Someone Else", status: "answered", teacherName: "Fake" };
  const r = await call("POST", "/api/doubts", rohan, form(claims, PNG, "image/png", "../../evil.png"));
  assert.equal(r.status, 201);
  const d = r.json.doubt;
  doubtId = d.id;
  assert.deepEqual([d.studentName, d.exam, d.subject, d.questionText, d.questionImage, d.status, d.teacherName], ["Rohan Das", "madhyamik", "mathematics", "Why is √x² not x?", true, "open", undefined]);
  const saved = JSON.parse(readFileSync(DOUBTS, "utf8")).doubts[0];
  assert.deepEqual([saved.studentId, saved.exam], ["rohan", "madhyamik"]);
  assert.match(saved.questionImage, /^[0-9a-f-]{36}\.png$/);
  assert.deepEqual(photos(), [saved.questionImage]);
  assert.ok(!JSON.stringify(r.json).includes(saved.questionImage), "the file name stays on the server");
  assert.deepEqual(remembered, ["rohan: Why is √x² not x?"], "saved to the student's own space, and its failure didn't fail the doubt");

  const mine = await call("GET", "/api/doubts/mine", rohan);
  assert.deepEqual([mine.json.doubts.length, mine.json.answeredCount], [1, 0]);
  assert.equal((await call("GET", "/api/doubts/mine?subject=english", rohan)).json.doubts.length, 0);
  assert.equal((await call("GET", "/api/doubts/mine?subject=biology", rohan)).status, 400);
  const image = await call("GET", `/api/doubts/${doubtId}/image/question`, rohan);
  assert.deepEqual([image.status, image.bytes.equals(PNG)], [200, true]);
  assert.deepEqual(["content-type", "x-content-type-options", "cache-control"].map((h) => image.headers.get(h)), ["image/png", "nosniff", "private, no-store"]);
});

await test("2. no other student and no teacher of another exam or subject can see, open or answer it", async () => {
  for (const [who, cookie] of [["same exam", ananya], ["other exam", tanisha]] as const) {
    const mine = await call("GET", "/api/doubts/mine", cookie);
    assert.deepEqual([mine.status, mine.json], [200, { doubts: [], answeredCount: 0 }], who);
    assert.equal((await call("GET", `/api/doubts/${doubtId}/image/question`, cookie)).status, 403, who);
    assert.equal((await call("GET", "/api/doubts/teacher", cookie)).status, 403, who);
  }
  for (const [who, cookie] of [["english", englishTeacher], ["wbjee physics", physicsTeacher]] as const) {
    for (const query of ["", "?exam=madhyamik&subject=mathematics"]) {
      const seen = await call("GET", `/api/doubts/teacher${query}`, cookie);
      assert.deepEqual([seen.status, seen.json], [200, { doubts: [], openCount: 0 }], who + query);
    }
    assert.equal((await call("POST", `/api/doubts/${doubtId}/answer`, cookie, { solutionText: "x", exam: "madhyamik", subject: "mathematics" })).status, 403, who);
    assert.equal((await call("POST", `/api/doubts/${doubtId}/answer`, cookie, form({ solutionText: "x" }, PNG))).status, 403, who);
    assert.equal((await call("GET", `/api/doubts/${doubtId}/image/question`, cookie)).status, 403, who);
  }
  // roles and signed-out visitors
  assert.equal((await call("POST", `/api/doubts/${doubtId}/answer`, rohan, { solutionText: "my own answer" })).status, 403);
  assert.equal((await call("POST", "/api/doubts", mathsTeacher, { subject: "mathematics", questionText: "x" })).status, 403);
  assert.equal((await call("GET", "/api/doubts/mine", mathsTeacher)).status, 403);
  for (const [method, path] of [["POST", "/api/doubts"], ["GET", "/api/doubts/mine"], ["GET", "/api/doubts/teacher"], ["POST", `/api/doubts/${doubtId}/answer`], ["GET", `/api/doubts/${doubtId}/image/question`]] as const) {
    assert.equal((await call(method, path)).status, 401, path);
  }
  // the photo has no public address
  for (const path of [`/data/doubt-uploads/${photos()[0]}`, `/doubt-uploads/${photos()[0]}`]) assert.equal((await call("GET", path)).status, 404, path);
  assert.equal(photos().length, 1, "refused answers left no photo behind");
});

await test("3. the matching teacher answers with text and a photo, and the student sees both at once", async () => {
  const before = await call("GET", "/api/doubts/teacher", mathsTeacher);
  assert.deepEqual([before.json.openCount, before.json.doubts[0].studentName, before.json.doubts[0].questionText], [1, "Rohan Das", "Why is √x² not x?"]);
  assert.equal((await call("GET", `/api/doubts/${doubtId}/image/question`, mathsTeacher)).status, 200);
  assert.equal((await call("GET", `/api/doubts/${doubtId}/image/solution`, mathsTeacher)).status, 404, "no solution yet");
  assert.equal((await call("POST", `/api/doubts/${doubtId}/answer`, mathsTeacher, { solutionText: "   " })).status, 400);
  assert.equal((await call("POST", `/api/doubts/${doubtId}/answer`, mathsTeacher, { solutionText: "x".repeat(4001) })).status, 400);
  assert.equal((await call("POST", "/api/doubts/nope/answer", mathsTeacher, { solutionText: "x" })).status, 404);

  // two answers at once: exactly one is kept, with no photo left over from the other
  const both = await Promise.all([1, 2].map(() => call("POST", `/api/doubts/${doubtId}/answer`, mathsTeacher, form({ solutionText: "√x² = |x|", teacherName: "Fake" }, PNG))));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  assert.equal(photos().length, 2);

  const mine = await call("GET", "/api/doubts/mine?subject=mathematics", rohan);
  const d = mine.json.doubts[0];
  assert.deepEqual([mine.json.answeredCount, d.status, d.solutionText, d.solutionImage, d.teacherName], [1, "answered", "√x² = |x|", true, "Anirban Sir"]);
  assert.ok(Date.parse(d.answeredAt) >= Date.parse(d.createdAt));
  const solution = await call("GET", `/api/doubts/${doubtId}/image/solution`, rohan);
  assert.deepEqual([solution.status, solution.bytes.equals(PNG)], [200, true]);
  for (const cookie of [ananya, tanisha, englishTeacher, physicsTeacher]) assert.equal((await call("GET", `/api/doubts/${doubtId}/image/solution`, cookie)).status, 403);
  assert.equal((await call("GET", "/api/doubts/teacher", mathsTeacher)).json.openCount, 0);
});

await test("4. bad input is a 400 and saves nothing: empty, too long, wrong subject, not an image, too big", async () => {
  const count = () => JSON.parse(readFileSync(DOUBTS, "utf8")).doubts.length as number;
  const [doubtsBefore, photosBefore] = [count(), photos().length];
  const text = Buffer.from("<script>alert(1)</script>");
  const gif = Buffer.from("GIF89a\x01\x00\x01\x00", "latin1");
  const cases: Array<[string, string, unknown]> = [
    ["empty", "empty_doubt", { subject: "mathematics", questionText: "  " }],
    ["not text", "empty_doubt", { subject: "mathematics", questionText: { a: 1 } }],
    ["too long", "text_too_long", { subject: "mathematics", questionText: "x".repeat(2001) }],
    ["no subject", "invalid_subject", { questionText: "x" }],
    ["a subject of another exam", "invalid_subject", { subject: "biology", questionText: "x" }],
    ["wrong type", "invalid_image", form({ subject: "mathematics" }, text, "text/html", "x.html")],
    ["renamed file", "invalid_image", form({ subject: "mathematics" }, text)],
    ["type and bytes differ", "invalid_image", form({ subject: "mathematics" }, PNG, "image/jpeg", "x.jpg")],
    ["gif", "invalid_image", form({ subject: "mathematics" }, gif, "image/gif", "x.gif")],
    ["over 5 MB", "image_too_large", form({ subject: "mathematics" }, Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]))],
  ];
  for (const [name, error, body] of cases) {
    const r = await call("POST", "/api/doubts", rohan, body);
    assert.deepEqual([r.status, r.json.error], [400, error], name);
  }
  assert.deepEqual([count(), photos().length], [doubtsBefore, photosBefore]);
  // a photo alone is enough, in every accepted format
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  const webp = Buffer.from("RIFF\x04\x00\x00\x00WEBPVP8 ", "latin1");
  for (const [bytes, type] of [[jpg, "image/jpeg"], [webp, "image/webp"]] as const) {
    const r = await call("POST", "/api/doubts", ananya, form({ subject: "english" }, bytes, type, "x"));
    assert.equal(r.status, 201, type);
    assert.equal((await call("GET", `/api/doubts/${r.json.doubt.id}/image/question`, englishTeacher)).headers.get("content-type"), type);
  }
  assert.equal((await call("GET", "/api/doubts/teacher", mathsTeacher)).json.doubts.length, 1, "english doubts don't reach the maths teacher");
});

await test("5. doubts survive a restart; an unreadable file is never overwritten", async () => {
  assert.equal(new DoubtStore({ file: DOUBTS, uploadsDir: UPLOADS }).get(doubtId).status, "answered");
  const broken = join(tmpRoot, "broken.json");
  writeFileSync(broken, '{"version":1,"doubts":[');
  const realError = console.error;
  console.error = () => {};
  const off = new DoubtStore({ file: broken, uploadsDir: UPLOADS });
  await assert.rejects(off.ask({ studentId: "rohan", studentName: "R", exam: "madhyamik", subject: "mathematics", questionText: "x" }), { status: 503 });
  console.error = realError;
  assert.equal(readFileSync(broken, "utf8"), '{"version":1,"doubts":[');
});

const PASSWORD = "correct horse 9";
const register = async (extra: Record<string, string>) => {
  const r = await call("POST", "/api/auth/register", "", { password: PASSWORD, language: "bn", ...extra });
  assert.equal(r.status, 201);
  return { cookie: r.cookie, id: r.json.user.userId as string };
};

await test("6. profile details show the owner's own email and space, and never a hash", async () => {
  const s = await register({ name: "Mitali Sen", email: "mitali@example.com", exam: "wbjee" });
  const me = (await call("GET", "/api/auth/me", s.cookie)).json;
  assert.deepEqual([me.email, me.isRegistered, me.role, me.exam, me.subject, me.language, me.spaceId], ["mitali@example.com", true, "student", "wbjee", null, "bn", `student_${s.id}`]);
  assert.doesNotMatch(JSON.stringify(me), /hash|argon/i);
  const student = (await call("GET", "/api/auth/me", rohan)).json;
  assert.deepEqual([student.email, student.isRegistered, student.spaceId], [null, false, "student_rohan"]);
  const teacher = (await call("GET", "/api/auth/me", mathsTeacher)).json;
  assert.deepEqual([teacher.email, teacher.isRegistered, teacher.subject, teacher.spaceId], [null, false, "mathematics", null]);
});

await test("7. delete account: refused for demo profiles; erases exactly one student's account, doubts, photos and record", async () => {
  assert.equal((await call("DELETE", "/api/auth/account")).status, 401);
  const usersBefore = readFileSync(USERS, "utf8");
  for (const cookie of [rohan, mathsTeacher]) {
    const r = await call("DELETE", "/api/auth/account", cookie);
    assert.deepEqual([r.status, r.json.error, r.setCookie], [403, "demo_profile", ""]);
  }
  assert.equal(readFileSync(USERS, "utf8"), usersBefore);

  const s = await register({ name: "Riya Das", email: "riya@example.com", exam: "madhyamik" });
  const kept = photos();
  const asked = await call("POST", "/api/doubts", s.cookie, form({ subject: "mathematics", questionText: "help" }, PNG));
  assert.equal((await call("POST", `/api/doubts/${asked.json.doubt.id}/answer`, mathsTeacher, form({ solutionText: "done" }, PNG))).status, 200);
  assert.equal(photos().length, kept.length + 2);
  assert.ok(store.getStudent(s.id));

  const r = await call("DELETE", "/api/auth/account", s.cookie);
  assert.deepEqual([r.status, r.json], [200, { deleted: true }]);
  assert.match(r.setCookie, /shikkhok_session=;.*Max-Age=0/);
  assert.deepEqual(photos().sort(), kept.sort(), "both photos are gone, everyone else's stay");
  assert.doesNotMatch(readFileSync(DOUBTS, "utf8"), new RegExp(s.id));
  assert.doesNotMatch(readFileSync(USERS, "utf8"), /riya@example\.com/);
  assert.match(readFileSync(USERS, "utf8"), /mitali@example\.com/);
  assert.equal(store.getStudent(s.id), null);
  assert.ok(store.getStudent("rohan"));
  // the old cookie, the old password and the old id are all dead; the email is free again
  assert.equal((await call("GET", "/api/auth/me", s.cookie)).status, 401);
  assert.equal((await call("GET", "/api/doubts/mine", s.cookie)).status, 401);
  assert.equal((await call("POST", "/api/auth/password-login", "", { email: "riya@example.com", password: PASSWORD })).status, 401);
  assert.equal((await call("GET", "/api/doubts/teacher", mathsTeacher)).json.doubts.length, 1);
  assert.notEqual((await register({ name: "Riya Das", email: "riya@example.com", exam: "madhyamik" })).id, s.id);
});

await test("8. a deleted teacher account ends too; the solutions they sent stay with the student", async () => {
  const teacher = await register({ name: "Sourav Pal", email: "sourav@example.com", role: "teacher", exam: "madhyamik", subject: "mathematics" });
  const asked = await call("POST", "/api/doubts", ananya, { subject: "mathematics", questionText: "What is a surd?" });
  assert.equal((await call("POST", `/api/doubts/${asked.json.doubt.id}/answer`, teacher.cookie, { solutionText: "An irrational root." })).status, 200);
  assert.deepEqual((await call("DELETE", "/api/auth/account", teacher.cookie)).json, { deleted: true });
  assert.equal((await call("GET", "/api/doubts/teacher", teacher.cookie)).status, 401);
  assert.equal((await call("GET", "/api/doubts/mine?subject=mathematics", ananya)).json.doubts[0].teacherName, "Sourav Pal");
});

console.warn = realWarn;
server.close();
await store.stop();
assert.deepEqual(realState(), realBefore, "data/ untouched");
for (const file of [".gitignore", ".dockerignore"]) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  assert.ok(lines.includes("data/doubts.json") && lines.includes("data/doubt-uploads/"), file);
}
rmSync(tmpRoot, { recursive: true, force: true });
console.log(failed ? `\n${failed} test(s) failed` : "\nAll doubt tests passed");
process.exit(failed ? 1 : 0);
