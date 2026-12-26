import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { posOf } from "@/lib/book";
import { heardLines, keep, writeQuestions } from "@/lib/quiz";
import { sample, twoPages } from "./sample";

let sent: string[] = [];
let reply: (body: { model: string }) => string = () => "{}";

/** Stands in for the models: keeps everything that was sent, and answers with `reply`. */
beforeEach(() => {
  sent = [];
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    sent.push(init.body);
    return Response.json({ choices: [{ message: { content: reply(JSON.parse(init.body)) } }] });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

/** The sample with every line replaced by a marker that can be searched for. */
const marked = () => {
  const b = twoPages();
  let n = 0;
  b.pages.forEach((p) => p.segments.forEach((s) => (s.text = `line-${++n}-end`)));
  return b;
};

const draft = (more: object = {}) => ({ line: 17, quote: "मुझे तपेदिक हो गया है", asker: "aditya", question: "मैंने अपनी बीमारी के बारे में क्या बताया?", answer: "आदित्य को तपेदिक हो गया है।", ...more });
const at32 = { page: 0, seg: 31 };

test("no line past the stopping point reaches the model that writes questions", async () => {
  const b = marked();
  for (const at of [1, 9, 32, 33, 50]) {
    sent = [];
    await writeQuestions({ book: b, at: posOf(b, at), lang: "hi-IN" });
    const all = sent.join();
    expect(all).toContain(`line-${at}-end`);
    for (let later = at + 1; later <= 64; later++) expect(all).not.toContain(`line-${later}-end`);
  }
});

test("lines are numbered across pages and end where the listener stopped", () => {
  const b = twoPages();
  const lines = heardLines(b, { page: 1, seg: 2 });
  expect(lines.map((l) => l.n)).toEqual(Array.from({ length: 35 }, (_, i) => i + 1));
  expect(lines.at(-1)!.text).toBe(b.pages[1].segments[2].text);
});

test("a well-formed question is kept", () => {
  expect(keep(sample(), at32, "hi-IN", [draft()])).toEqual([{ asker: "aditya", question: draft().question, answer: draft().answer, line: 17 }]);
});

test.each([
  ["a line past the stopping point", { line: 40 }],
  ["a line number that isn't one", { line: "17" }],
  ["words that are on no heard line", { quote: "समुद्र के किनारे एक घर" }],
  ["an asker who isn't in the book", { asker: "doctor" }],
  ["an empty question", { question: "  " }],
  ["an empty answer", { answer: "" }],
  ["a missing field", { answer: undefined }],
  ["the wrong language", { question: "What did I say about my illness?", answer: "Aditya has tuberculosis." }],
  ["its own answer inside the question", { question: "क्या यह सच है कि आदित्य को तपेदिक हो गया है?" }],
])("a question with %s is dropped", (_, wrong) => {
  expect(keep(sample(), at32, "hi-IN", [draft(wrong)])).toEqual([]);
});

test("nobody asks before their first line", () => {
  const early = draft({ line: 2, quote: "थाली पर टूट पड़ा" });
  expect(keep(sample(), { page: 0, seg: 5 }, "hi-IN", [early])).toEqual([]);
  expect(keep(sample(), { page: 0, seg: 6 }, "hi-IN", [early])).toHaveLength(1);
});

test("the quoted words correct a miscounted line, but never to one that hasn't been heard", () => {
  expect(keep(sample(), at32, "hi-IN", [draft({ line: 15 })])[0].line).toBe(17);
  expect(keep(sample(), { page: 0, seg: 8 }, "hi-IN", [draft({ line: 5 })])).toEqual([]);
});

test("a question already asked is not asked again", () => {
  expect(keep(sample(), at32, "hi-IN", [draft(), draft()])).toHaveLength(1);
  expect(keep(sample(), at32, "hi-IN", [draft()], [draft().question + " "])).toEqual([]);
});

test("a garbled reply gives a message a person can read", async () => {
  reply = () => "Sure! Here are some questions";
  await expect(writeQuestions({ book: sample(), at: at32, lang: "hi-IN" })).rejects.toThrow("The questions came back garbled. Try again.");
});
