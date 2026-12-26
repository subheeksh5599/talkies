import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { POST as mark } from "@/app/api/mark/route";
import { POST as quiz } from "@/app/api/quiz/route";
import { slim } from "@/lib/book";
import { sample } from "./sample";

let transcript = "";
let verdict = "right";
let spoken: { speaker: string; target_language_code: string } | null = null;

/** Stands in for hearing, both models and the voice. */
beforeEach(() => {
  spoken = null;
  verdict = "right";
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    if (url.endsWith("/speech-to-text")) return Response.json({ transcript, language_code: "hi-IN" });
    if (url.endsWith("/text-to-speech")) {
      spoken = JSON.parse(init.body);
      return Response.json({ audios: [btoa("mp3")] });
    }
    const judging = JSON.parse(init.body).messages[0].content.includes("Return only JSON");
    return Response.json({ choices: [{ message: { content: judging ? `{"mark":"${verdict}","questions":[]}` : "हाँ, मुझे तपेदिक है।" } }] });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const card = { asker: "aditya", question: "मैंने क्या बताया?", answer: "आदित्य को तपेदिक है।", line: 17 };
const base = () => ({ book: slim(sample()), at: { page: 0, seg: 31 }, card, asked: "hi-IN", listen: "hi-IN" });

function askMark(payload: object, answer: string | Blob = "TB") {
  const form = new FormData();
  form.append("payload", JSON.stringify(payload));
  form.append(typeof answer === "string" ? "answer" : "audio", answer);
  return mark(new Request("http://test/api/mark", { method: "POST", body: form }));
}
const askQuiz = (body: object) => quiz(new Request("http://test/api/quiz", { method: "POST", body: JSON.stringify(body) }));

test("a marked answer is spoken in the voice of the person who asked", async () => {
  const res = await askMark(base());
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ said: "TB", lang: "hi-IN", mark: "right", emotion: "warm", voice: "ratan_hi_latenight" });
  expect(spoken).toMatchObject({ speaker: "ratan_hi_latenight", target_language_code: "hi-IN" });
});

test("the narrator can ask too, in the narrator's voice", async () => {
  const res = await askMark({ ...base(), card: { ...card, asker: "narrator" } });
  expect((await res.json()).voice).toBe("roopa_hi_narration");
});

test("a recording is heard, and one with only a name in it is refused", async () => {
  transcript = "मुझे तपेदिक हो गया";
  expect((await (await askMark(base(), new Blob(["x"], { type: "audio/webm" }))).json()).said).toBe(transcript);
  transcript = "करुणा।";
  const res = await askMark(base(), new Blob(["x"], { type: "audio/webm" }));
  expect(res.status).toBe(422);
  expect((await res.json()).step).toBe("hearing");
});

test.each([
  ["a line not heard yet", { at: { page: 0, seg: 8 } }],
  ["a position outside the book", { at: { page: 3, seg: 0 } }],
  ["an unknown asker", { card: { ...card, asker: "doctor" } }],
  ["no question", { card: { ...card, question: "" } }],
  ["an expected answer that is too long", { card: { ...card, answer: "a".repeat(301) } }],
  ["an unknown language", { asked: "xx" }],
  ["no book", { book: null }],
])("marking with %s is a 400", async (_, wrong) => {
  const res = await askMark({ ...base(), ...wrong });
  expect(res.status).toBe(400);
  expect((await res.json()).step).toBe("input");
});

test("an empty or endless answer is a 400", async () => {
  expect((await askMark(base(), "  ")).status).toBe(400);
  expect((await askMark(base(), "a".repeat(501))).status).toBe(400);
});

test("questions need a book, a position in it and a language", async () => {
  const good = { book: slim(sample()), at: { page: 0, seg: 31 }, listen: "hi-IN" };
  for (const wrong of [{ book: {} }, { at: { page: 0, seg: 99 } }, { listen: "fr" }]) expect((await askQuiz({ ...good, ...wrong })).status).toBe(400);
});

test("when no question survives the checks, the listener is told to listen further", async () => {
  const res = await askQuiz({ book: slim(sample()), at: { page: 0, seg: 8 }, listen: "hi-IN" });
  expect(res.status).toBe(422);
  expect((await res.json()).error).toContain("Listen a little further");
});

test("a miss with a try left is not answered or spoken, and the last one is", async () => {
  verdict = "missed";
  const first = await (await askMark({ ...base(), tryAgain: true })).json();
  expect(first).toMatchObject({ said: "TB", mark: "missed" });
  expect(JSON.stringify(first)).not.toContain("तपेदिक");
  expect(spoken).toBeNull();
  expect((await (await askMark(base())).json()).reply).toContain("तपेदिक");
});
