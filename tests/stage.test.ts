import { afterEach, expect, test, vi } from "vitest";
import { openBook, startsNewBook, useStage } from "@/lib/stage";
import { loadSpeed } from "@/lib/store";
import { sample } from "./sample";

test("a visitor's photo starts a new book when only the sample is open, changed or not", () => {
  expect(startsNewBook(null)).toBe(true);
  expect(startsNewBook(sample())).toBe(true);
  expect(startsNewBook({ ...sample(), touched: true })).toBe(true);
  expect(startsNewBook({ ...sample(), id: "mine" })).toBe(false);
});

afterEach(() => vi.unstubAllGlobals());

test("only a listener with no saved place is treated as new, and a saved place is kept", () => {
  const disk: Record<string, string> = {};
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", { getItem: (k: string) => disk[k] ?? null, setItem: (k: string, v: string) => { disk[k] = v; } });
  useStage.setState({ books: [sample()] });
  openBook("sample-ma");
  expect(useStage.getState().newHere).toBe(true);
  const places = JSON.stringify({ "sample-ma": { pos: { page: 0, seg: 2 }, listen: "hi-IN" } });
  disk["talkies:places:v1"] = places;
  openBook("sample-ma");
  expect(useStage.getState()).toMatchObject({ newHere: false, pos: { page: 0, seg: 2 } });
  expect(disk["talkies:places:v1"]).toBe(places);
});

test("a saved speed is kept, and one that is not offered falls back to normal", () => {
  let saved = "1.25";
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", { getItem: () => saved });
  expect(loadSpeed()).toBe(1.25);
  saved = "40";
  expect(loadSpeed()).toBe(1);
});
