import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import voices from "@/lib/voices.json";
import { totalLines } from "@/lib/book";
import { sample } from "./sample";

const castable = voices.filter((v) => v.cast);

test("261 voices are listed and 220 are offered to casting", () => {
  expect([voices.length, castable.length]).toEqual([261, 220]);
});

test("every voice offered to casting has a gender and a measured pitch", () => {
  expect(castable.filter((v) => !v.gender || !v.f0)).toEqual([]);
});

test("voice ids are unique", () => {
  expect(new Set(voices.map((v) => v.id)).size).toBe(voices.length);
});

test("the sample has 32 lines and a recording for each", () => {
  const b = sample();
  expect(totalLines(b)).toBe(32);
  expect(b.pages[0].segments.filter((s) => !s.audio || !existsSync(`public${s.audio}`))).toEqual([]);
});

test("every role in the sample is played by a voice from the catalog", () => {
  const b = sample();
  const used = [b.narrator["hi-IN"]!.voice, ...b.cast.map((c) => c.voices["hi-IN"]!.voice)];
  expect(used.filter((id) => !castable.some((v) => v.id === id))).toEqual([]);
});
