import { expect, test } from "vitest";
import { voiceFor } from "@/lib/book";
import { storySoFar } from "@/lib/character";
import { sample, twoPages } from "./sample";

test("the story ends at the line the listener stopped on", () => {
  const b = sample();
  const { story } = storySoFar(b, { page: 0, seg: 8 });
  expect(story.split("\n")).toHaveLength(9);
  expect(story).toContain(b.pages[0].segments[8].text);
});

test("no later line reaches the model, at any stopping point", () => {
  const b = sample();
  const segs = b.pages[0].segments;
  segs.forEach((s, i) => (s.text = `line-${i}-end`));
  segs.forEach((_, at) => {
    const { story } = storySoFar(b, { page: 0, seg: at });
    for (let later = at + 1; later < segs.length; later++) expect(story).not.toContain(`line-${later}-end`);
  });
});

test("later pages are cut, earlier pages are kept whole", () => {
  const b = twoPages();
  b.pages[1].segments.forEach((s, i) => (s.text = `second-${i}-end`));
  const first = b.pages[0].segments.length;
  expect(storySoFar(b, { page: 0, seg: 3 }).story).not.toContain("second-");
  expect(storySoFar(b, { page: 1, seg: 0 }, 1e6).story.split("\n")).toHaveLength(first + 1);
});

test("a long story keeps its most recent part", () => {
  const { story } = storySoFar(sample(), { page: 0, seg: 31 }, 200);
  expect(story.startsWith("…\n")).toBe(true);
  expect(story.length).toBeLessThanOrEqual(202);
});

test("a character's own lines stop at the same point", () => {
  const b = sample();
  const said = b.pages[0].segments.slice(0, 9).filter((s) => s.speaker === "karuna").map((s) => s.text);
  expect(storySoFar(b, { page: 0, seg: 8 }).own("karuna")).toEqual(said);
});

test("an answer in a language with no cast voice uses the voice they already have", () => {
  const b = sample();
  expect(voiceFor(b, "karuna", "ta-IN", "hi-IN")?.voice).toBe("shalini_hi_companion");
  expect(voiceFor(b, "narrator", "ta-IN", "hi-IN")?.voice).toBe("roopa_hi_narration");
  expect(voiceFor(b, "nobody", "ta-IN", "hi-IN")).toBeNull();
});
