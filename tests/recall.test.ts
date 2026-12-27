import { expect, test } from "vitest";
import { posOf } from "@/lib/book";
import { answered, heardEnough, inReach, nextStop, placeOf, split, spotOf, wait, waiting, WAITS, type Card } from "@/lib/recall";
import { sample, twoPages } from "./sample";

const NOW = 1_800_000_000_000;
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** A question whose answer is at line `source`, written when the listener was at line `heard`. */
const card = (source: number, heard: number, more: Partial<Card> = {}): Card => {
  const b = twoPages();
  return { id: `${source}`, asker: "karuna", question: "q", answer: "a", lang: "hi-IN", source: spotOf(b, posOf(b, source)), heard: spotOf(b, posOf(b, heard)), step: 0, due: NOW, ...more };
};

test("right answers wait 10 minutes, then 1, 3, 7 and 21 days, and stay at 21", () => {
  let c = card(5, 9);
  let now = NOW;
  const waits: number[] = [];
  for (let i = 0; i < 6; i++) {
    c = answered(c, "right", now);
    waits.push(c.due - now);
    now = c.due;
  }
  expect(waits).toEqual([10 * MIN, DAY, 3 * DAY, 7 * DAY, 21 * DAY, 21 * DAY]);
});

test("a miss goes back to the first wait, however far the question had come", () => {
  const c = answered(card(5, 9, { step: 4, last: "right" }), "missed", NOW);
  expect(c).toMatchObject({ step: 0, last: "missed", due: NOW + 10 * MIN });
  expect(answered(c, "right", c.due).due - c.due).toBe(DAY);
});

test("a partly right answer repeats its wait instead of moving up", () => {
  expect(answered(card(5, 9, { step: 2, last: "right" }), "partly", NOW)).toMatchObject({ step: 2, due: NOW + WAITS[2] });
  expect(answered(card(5, 9), "partly", NOW)).toMatchObject({ step: 0, due: NOW + WAITS[0] });
});

test("answering leaves the original card untouched", () => {
  const c = card(5, 9);
  const copy = structuredClone(c);
  answered(c, "right", NOW);
  expect(c).toEqual(copy);
});

test("a question is due from its moment on, longest waiting first", () => {
  const cards = [card(1, 9, { due: NOW + 1 }), card(2, 9, { due: NOW }), card(3, 9, { due: NOW - DAY })];
  const { due, later } = split(cards, NOW);
  expect(due.map((c) => c.id)).toEqual(["3", "2"]);
  expect(later.map((c) => c.id)).toEqual(["1"]);
});

test("a question whose line is past the listener is not shown", () => {
  const b = twoPages();
  for (let at = 1; at <= 40; at++) {
    const seen = inReach(b, [5, 17, 31, 36].map((n) => card(n, n)), posOf(b, at)).map((c) => Number(c.id));
    expect(seen).toEqual([5, 17, 31, 36].filter((n) => n <= at));
  }
});

test("a question written further on is not shown either, though its own line is behind", () => {
  const b = twoPages();
  expect(inReach(b, [card(5, 32)], posOf(b, 9))).toEqual([]);
  expect(inReach(b, [card(5, 32)], posOf(b, 32))).toHaveLength(1);
});

test("a question follows its page, and goes when the page is removed", () => {
  const b = twoPages();
  const second = card(33, 33);
  const without = { ...b, pages: b.pages.slice(1) };
  expect(placeOf(without, second.source)).toEqual({ page: 0, seg: 0 });
  expect(placeOf(sample(), second.source)).toBeNull();
  expect(inReach(sample(), [second], posOf(sample(), 32))).toEqual([]);
});

test("waits read as people say them", () => {
  const says = [[0, "now"], [30_000, "in 1 minute"], [10 * MIN + 5000, "in 10 minutes"], [59.8 * MIN, "in 1 hour"], [60 * MIN, "in 1 hour"], [DAY, "in 1 day"], [21 * DAY, "in 21 days"]] as const;
  for (const [left, text] of says) expect(wait(NOW + left, NOW)).toBe(text);
});

test("hidden questions say how far on they are, without saying what they ask", () => {
  const b = twoPages();
  const cards = [card(5, 32), card(12, 20)];
  expect(nextStop(b, cards, posOf(b, 9))).toBe(20);
  expect(nextStop(b, cards, posOf(b, 20))).toBe(32);
  expect(nextStop(b, cards, posOf(b, 32))).toBeNull();
});

test("questions start once six lines are heard, or all of a shorter book", () => {
  const b = sample();
  expect(heardEnough(b, posOf(b, 5))).toBe(false);
  expect(heardEnough(b, posOf(b, 6))).toBe(true);
  b.pages[0].segments = b.pages[0].segments.slice(0, 3);
  expect(heardEnough(b, posOf(b, 3))).toBe(true);
});

test("the sidebar counts only questions that are due and behind the listener", () => {
  const b = twoPages();
  const cards = [card(5, 9), card(6, 9, { due: NOW + MIN }), card(20, 32)];
  expect(waiting(b, cards, posOf(b, 9), NOW)).toBe(1);
  expect(waiting(b, cards, posOf(b, 9), NOW + MIN)).toBe(2);
  expect(waiting(b, cards, posOf(b, 32), NOW + MIN)).toBe(3);
});
