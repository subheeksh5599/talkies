import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { posOf } from "@/lib/book";
import { spotOf, WAITS, type Card } from "@/lib/recall";
import { answerCard, goTo, removeBook, removePage, useStage, writeCards } from "@/lib/stage";
import { sample, twoPages } from "./sample";

let disk: Record<string, string>;
let sent: { path: string; body: string }[];
let reply: object = {};

beforeEach(() => {
  disk = {};
  sent = [];
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", { getItem: (k: string) => disk[k] ?? null, setItem: (k: string, v: string) => { disk[k] = v; } });
  vi.stubGlobal("fetch", async (path: string, init: { body: string | FormData }) => {
    sent.push({ path, body: typeof init.body === "string" ? init.body : String(init.body.get("payload")) });
    return Response.json(reply);
  });
  const mine = { ...twoPages(), id: "mine", title: "Mine" };
  const other = { ...sample(), id: "other" };
  useStage.setState({ books: [mine, other], bookId: "mine", pos: { page: 0, seg: 31 }, listen: "hi-IN", chats: {}, cards: { mine: [card("a", 5, 9), card("b", 17, 32)], other: [card("c", 5, 9)] }, quizzing: null, verdict: null, failure: null });
});
afterEach(() => vi.unstubAllGlobals());

const card = (id: string, source: number, heard: number): Card => {
  const b = twoPages();
  return { id, asker: "karuna", question: `question ${id}`, answer: "a", lang: "hi-IN", source: spotOf(b, posOf(b, source)), heard: spotOf(b, posOf(b, heard)), step: 0, due: 0 };
};
const ids = (book: string) => (useStage.getState().cards[book] ?? []).map((c) => c.id);
const saved = () => JSON.parse(disk["talkies:cards:v1"] ?? "{}");

test("removing a book removes its questions, and undo brings them back", () => {
  const undo = removeBook("mine");
  expect(ids("mine")).toEqual([]);
  expect(ids("other")).toEqual(["c"]);
  expect(Object.keys(saved())).toEqual(["other"]);
  undo();
  expect(ids("mine")).toEqual(["a", "b"]);
  expect(saved().mine).toHaveLength(2);
});

test("undoing the removal of a page brings its questions back in reach", () => {
  const b = useStage.getState().books[0];
  const undo = removePage("mine", 0)!;
  expect(useStage.getState().books[0].pages).toHaveLength(1);
  expect(ids("mine")).toEqual(["a", "b"]);
  undo();
  expect(useStage.getState().books[0].pages.map((p) => p.id)).toEqual(b.pages.map((p) => p.id));
});

test("new questions are kept with the line they came from and are due at once", async () => {
  reply = { questions: [{ asker: "aditya", question: "q", answer: "a", line: 17 }] };
  await writeCards();
  const fresh = useStage.getState().cards.mine.at(-1)!;
  expect(fresh).toMatchObject({ asker: "aditya", lang: "hi-IN", step: 0, source: { seg: 16 }, heard: { seg: 31 } });
  expect(fresh.due).toBeLessThanOrEqual(Date.now());
  expect(saved().mine).toHaveLength(3);
});

test("a question from further on is not sent along as already asked", async () => {
  reply = { questions: [] };
  goTo(posOf(twoPages(), 9));
  await writeCards();
  expect(JSON.parse(sent[0].body).had).toEqual(["question a"]);
});

test("a marked answer moves that question and no other", async () => {
  reply = { said: "x", lang: "hi-IN", mark: "missed", reply: "r", emotion: "tender", voice: "v", audio: btoa("mp3") };
  const before = Date.now();
  expect(await answerCard(useStage.getState().cards.mine[1], "x")).toBe(true);
  const [a, b] = useStage.getState().cards.mine;
  expect(a.last).toBeUndefined();
  expect(b.last).toBe("missed");
  expect(b.due).toBeGreaterThanOrEqual(before + WAITS[0]);
  expect(JSON.parse(sent[0].body).card.line).toBe(17);
  expect(useStage.getState().verdict).toMatchObject({ card: "b", mark: "missed", a: "r" });
});

test("a first miss gives the line before as a hint and leaves the question due", async () => {
  reply = { said: "x", lang: "hi-IN", mark: "missed" };
  const card = useStage.getState().cards.mine[1];
  await answerCard(card, "x");
  expect(JSON.parse(sent[0].body).tryAgain).toBe(true);
  expect(useStage.getState().hint).toEqual({ card: "b", said: "x", at: { page: 0, seg: 15 } });
  expect(useStage.getState().verdict).toBeNull();
  expect(useStage.getState().cards.mine[1]).toEqual(card);
});

test("the second try is the last, and a right answer after a hint does not move the question up", async () => {
  const card = { ...useStage.getState().cards.mine[1], step: 2, last: "right" as const };
  useStage.setState({ cards: { mine: [card] }, hint: { card: "b", said: "x", at: { page: 0, seg: 15 } } });
  reply = { said: "y", lang: "hi-IN", mark: "right", reply: "r", emotion: "warm", voice: "v", audio: btoa("mp3") };
  await answerCard(card, "y");
  expect(JSON.parse(sent[0].body).tryAgain).toBe(false);
  expect(useStage.getState()).toMatchObject({ hint: null, verdict: { mark: "right", hinted: true } });
  expect(useStage.getState().cards.mine[0]).toMatchObject({ step: 2, last: "partly" });
});
