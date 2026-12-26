import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { posOf } from "@/lib/book";
import { heardLines, keep, markAnswer, QUIZ_MODELS, writeQuestions } from "@/lib/quiz";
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

const card = { asker: "aditya", question: draft().question, answer: draft().answer, line: 17 };
/** The judge says `mark`, and the person who asked says each of `says` in turn. */
const answers = (mark: string, ...says: string[]) => (b: { model: string }) => (QUIZ_MODELS.includes(b.model) ? `{"they_said":"","compare":"","mark":"${mark}"}` : says.length > 1 ? says.shift()! : says[0]);

test("no line past the stopping point reaches the models that mark and reply", async () => {
  const b = marked();
  reply = answers("partly", "ठीक है।");
  for (const at of [17, 20, 32]) {
    sent = [];
    await markAnswer({ book: b, at: posOf(b, at), card, said: "वह बीमार है", lang: "hi-IN" });
    const all = sent.join();
    expect(all).toContain("line-17-end");
    for (let later = at + 1; later <= 64; later++) expect(all).not.toContain(`line-${later}-end`);
  }
});

test("a wrong answer never reaches the model that replies, so it can't be repeated as fact", async () => {
  reply = answers("missed", "मुझे तपेदिक हो गया है।");
  const r = await markAnswer({ book: sample(), at: at32, card, said: "पैर टूट गया", lang: "hi-IN" });
  expect(r).toEqual({ mark: "missed", reply: "मुझे तपेदिक हो गया है।" });
  expect(sent[0]).toContain("पैर टूट गया");
  expect(sent[1]).not.toContain("पैर टूट गया");
});

test("a reply in the wrong script, or with the speaker's own name in it, is asked for again", async () => {
  reply = answers("right", "Yes, I said तपेदिक.", "हाँ, मुझे तपेदिक है।");
  expect((await markAnswer({ book: sample(), at: at32, card, said: "TB", lang: "hi-IN" })).reply).toBe("हाँ, मुझे तपेदिक है।");
  reply = answers("right", "आदित्य को तपेदिक है।", "हाँ, मुझे तपेदिक है।");
  expect((await markAnswer({ book: sample(), at: at32, card, said: "TB", lang: "hi-IN" })).reply).toBe("हाँ, मुझे तपेदिक है।");
});

test("a reply stops after two sentences", async () => {
  reply = answers("right", "Yes. I had tuberculosis. Yes, that is right. Right.");
  expect((await markAnswer({ book: sample(), at: at32, card, said: "TB", lang: "en-IN" })).reply).toBe("Yes. I had tuberculosis.");
});

test("a verdict that isn't one of the three is refused", async () => {
  reply = answers("perfect", "x");
  await expect(markAnswer({ book: sample(), at: at32, card, said: "TB", lang: "en-IN" })).rejects.toThrow("could not be marked");
});
