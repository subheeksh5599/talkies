import { expect, test } from "vitest";
import { canRecap, clampPos, firstSpoken, hasSpoken, heardText, lineNo, linesOf, pageNo, pageTotal, posOf, recast, slim, step, totalLines, voiceOf } from "@/lib/book";
import { sample, twoPages } from "./sample";

test("line numbers and positions convert both ways across pages", () => {
  const b = twoPages();
  for (let n = 1; n <= totalLines(b); n++) expect(lineNo(b, posOf(b, n))).toBe(n);
});

test("a line number outside the book lands on the nearest line", () => {
  const b = sample();
  expect(lineNo(b, posOf(b, -5))).toBe(1);
  expect(lineNo(b, posOf(b, 999))).toBe(32);
});

test("next line crosses the page turn and stops at both ends", () => {
  const b = twoPages();
  expect(step(b, { page: 0, seg: 31 }, 1)).toEqual({ page: 1, seg: 0 });
  expect(step(b, { page: 0, seg: 0 }, -1)).toBeNull();
  expect(step(b, { page: 1, seg: 31 }, 1)).toBeNull();
});

test("a saved position on a removed page goes back to the start", () => {
  expect(clampPos(sample(), { page: 4, seg: 2 })).toEqual({ page: 0, seg: 0 });
  expect(clampPos(sample(), { page: 0, seg: 7 })).toEqual({ page: 0, seg: 7 });
});

test("a character can be asked only after their first line", () => {
  const b = sample();
  const first = linesOf(b, "karuna")[0];
  expect(hasSpoken(b, "karuna", { page: 0, seg: first.seg - 1 })).toBe(false);
  expect(hasSpoken(b, "karuna", { page: 0, seg: first.seg })).toBe(true);
});

test("recasting one role changes only that role's voice and recordings", () => {
  const b = sample();
  const after = recast(b, "karuna", "hi-IN", { voice: "test_hi_voice", confidence: 1, pitch: 0, manual: true });
  expect(voiceOf(after, "karuna", "hi-IN")?.voice).toBe("test_hi_voice");
  expect(voiceOf(after, "aditya", "hi-IN")).toEqual(voiceOf(b, "aditya", "hi-IN"));
  expect(linesOf(after, "karuna").every((l) => l.s.audio === undefined)).toBe(true);
  expect(linesOf(after, "aditya").map((l) => l.s.audio)).toEqual(linesOf(b, "aditya").map((l) => l.s.audio));
});

test("recasting leaves the original book untouched, so undo works", () => {
  const b = sample();
  const copy = structuredClone(b);
  recast(b, "narrator", "hi-IN", { voice: "x_hi_y", confidence: 1, pitch: 0 });
  expect(b).toEqual(copy);
});

test("the book sent with a question carries no audio paths or translations", () => {
  const sent = JSON.stringify(slim(sample()));
  expect(sent).not.toContain(".mp3");
  expect(sent).not.toContain("translated");
});

test("the first character line of the sample is Karuna's, at line 5", () => {
  const b = sample();
  const first = firstSpoken(b)!;
  expect(lineNo(b, first)).toBe(5);
  expect(b.pages[0].segments[first.seg].speaker).toBe("karuna");
});

test("a first character line can be on a later page, or missing", () => {
  const b = twoPages();
  b.pages[0].segments.forEach((s) => (s.speaker = "narrator"));
  expect(firstSpoken(b)).toEqual({ page: 1, seg: 4 });
  b.pages.pop();
  expect(firstSpoken(b)).toBeNull();
});

test("a recap waits until there is something to sum up", () => {
  const b = sample();
  expect(canRecap(heardText(b, { page: 0, seg: 0 }))).toBe(false);
  expect(canRecap(heardText(b, { page: 0, seg: 1 }))).toBe(true);
});

test("the story sent for a recap ends at the listener's line", () => {
  const b = twoPages();
  const story = heardText(b, { page: 1, seg: 0 });
  expect(story).toContain(b.pages[0].segments[31].text);
  expect(story.endsWith(b.pages[1].segments[0].text)).toBe(true);
});

test("pages keep their number in the whole book when the listener starts further in", () => {
  const [page] = sample().pages;
  const b = { ...sample(), pages: [{ ...page, no: 40 }, { ...page, id: "x", no: 42 }] };
  expect([pageNo(b, 0), pageNo(b, 1), pageTotal(b)]).toEqual([40, 42, 42]);
  expect(pageTotal({ ...b, rest: { next: 42, total: 318 } })).toBe(318);
  expect(pageTotal({ ...b, rest: { next: 42 } })).toBeUndefined();
  expect([pageNo(sample(), 0), pageTotal(sample())]).toEqual([1, 1]);
});
