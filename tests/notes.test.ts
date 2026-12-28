import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { POST as note } from "@/app/api/note/route";
import { posOf } from "@/lib/book";
import { asText, inOrder, type Note } from "@/lib/notes";
import { spotOf } from "@/lib/recall";
import { removeBook, removeNote, takeNote, useStage } from "@/lib/stage";
import { sample } from "./sample";

let disk: Record<string, string>;
let sent: { url: string; form: FormData }[];
let reply: object;
let route: ((form: FormData) => Promise<Response>) | null;

beforeEach(() => {
  disk = {};
  sent = [];
  route = null;
  reply = { text: "Aditya is hiding it.", transcript: "um, Karuna, no, Aditya is hiding it" };
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", { getItem: (k: string) => disk[k] ?? null, setItem: (k: string, v: string) => { disk[k] = v; } });
  vi.stubGlobal("fetch", async (url: string, init: { body: FormData }) => {
    sent.push({ url, form: init.body });
    return route && url === "/api/note" ? route(init.body) : Response.json(reply);
  });
  useStage.setState({ books: [{ ...sample(), id: "mine" }], bookId: "mine", pos: { page: 0, seg: 8 }, listen: "hi-IN", chats: {}, cards: {}, notes: {}, noting: false, failure: null });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const send = (form: FormData) => note(new Request("http://test/api/note", { method: "POST", body: form }));
const clip = (names?: string) => {
  const f = new FormData();
  f.append("audio", new Blob(["x"], { type: "audio/webm;codecs=opus" }));
  if (names !== undefined) f.append("names", names);
  return f;
};
const notes = () => useStage.getState().notes.mine ?? [];

test("a spoken thought goes to Dictate with the names from the book, and comes back finished", async () => {
  const res = await send(clip('["करुणा"]'));
  expect(await res.json()).toMatchObject({ text: "Aditya is hiding it.", heard: "um, Karuna, no, Aditya is hiding it" });
  expect(sent[0].url).toMatch(/\/v2\/dictate$/);
  expect(JSON.parse(String(sent[0].form.get("vocabulary")))).toEqual([{ word: "करुणा" }]);
  expect((sent[0].form.get("file") as File).type).toBe("audio/webm");
});

test("silence, which comes back as one stray word, is not kept as a note", async () => {
  reply = { text: "ஆமாம்.", transcript: "ஆமாம்." };
  expect((await send(clip())).status).toBe(422);
});

test("a note without a recording, or with names that are not a list, is a 400", async () => {
  expect((await send(new FormData())).status).toBe(400);
  expect((await send(clip("{}"))).status).toBe(400);
  expect((await send(clip("nope"))).status).toBe(400);
});

test("a spoken note is saved at the line it was made at, and only names already met are sent", async () => {
  route = send;
  const b = useStage.getState().books[0];
  useStage.setState({ pos: posOf(b, 5) });
  expect(await takeNote(new Blob(["x"], { type: "audio/webm" }))).toBe(true);
  expect(notes()[0]).toMatchObject({ text: "Aditya is hiding it.", at: { seg: 4 } });
  const met = new Set(b.pages[0].segments.slice(0, 5).map((s) => s.speaker));
  expect(JSON.parse(String(sent[0].form.get("names")))).toEqual(b.cast.filter((c) => met.has(c.id)).map((c) => c.name));
  expect(JSON.parse(disk["talkies:notes:v1"]).mine).toHaveLength(1);
});

test("a typed note is kept as it was typed, without calling anything", async () => {
  await takeNote("um, sad");
  expect(notes()[0].text).toBe("um, sad");
  expect(sent).toHaveLength(0);
});

test("a deleted note, and the notes of a removed book, come back with undo", async () => {
  await takeNote("one thought");
  const undo = removeNote("mine", notes()[0].id);
  expect(notes()).toEqual([]);
  undo();
  expect(notes()).toHaveLength(1);
  const back = removeBook("mine");
  expect(notes()).toEqual([]);
  back();
  expect(notes()).toHaveLength(1);
});

test("notes read in the order of the story, each under its line", () => {
  const b = sample();
  const at = (line: number): Note => ({ id: `${line}`, text: `note ${line}`, at: spotOf(b, posOf(b, line)), made: 100 - line });
  const lost: Note = { ...at(1), id: "lost", text: "lost", at: { ...at(1).at, page: "gone" } as Note["at"] };
  expect(inOrder(b, [lost, at(9), at(3)]).map((n) => n.id)).toEqual(["3", "9", "lost"]);
  const text = asText(b, [at(9), at(3)], "hi-IN");
  expect(text.indexOf("note 3")).toBeLessThan(text.indexOf("note 9"));
  expect(text).toContain(b.pages[0].segments[2].text);
});
