// When a question comes back, and which questions may be shown. Pure rules: no browser, no network.

import { lineNo, totalLines, type Pos } from "./book";
import type { Book, Lang } from "./types";

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** How long a question rests after each right answer in a row. The last wait repeats. */
export const WAITS = [10 * MIN, DAY, 3 * DAY, 7 * DAY, 21 * DAY];

export type Mark = "right" | "partly" | "missed";

/** A line, held by its page's id so that removing another page never points it at the wrong words. */
export type Spot = { page: string; seg: number };

export type Card = {
  id: string;
  asker: string; // "narrator" or a cast id
  question: string;
  answer: string;
  lang: Lang;
  source: Spot; // the line that holds the answer
  heard: Spot; // where the listener was when the question was written
  step: number; // which wait it is on
  due: number;
  last?: Mark; // unset until it has been answered once
};

export const spotOf = (b: Book, p: Pos): Spot => ({ page: b.pages[p.page].id, seg: p.seg });

/** Where a spot is in the book today, or null when its page is gone. */
export function placeOf(b: Book, s: Spot): Pos | null {
  const page = b.pages.findIndex((p) => p.id === s.page);
  return page >= 0 && b.pages[page].segments[s.seg] ? { page, seg: s.seg } : null;
}

/** A right answer moves one wait up, a partly right one repeats its wait, a miss starts again. */
export function answered(card: Card, mark: Mark, now: number): Card {
  const up = card.last ? card.step + 1 : 0;
  const step = mark === "missed" ? 0 : mark === "partly" ? card.step : Math.min(up, WAITS.length - 1);
  return { ...card, step, last: mark, due: now + WAITS[step] };
}

/**
 * The questions a listener at this line may see. Both the source line and the point the question was
 * written from must be behind them, because its wording can draw on anything heard up to that point.
 */
export function inReach(b: Book, cards: Card[], at: Pos): Card[] {
  const here = lineNo(b, at);
  const behind = (s: Spot) => {
    const p = placeOf(b, s);
    return !!p && lineNo(b, p) <= here;
  };
  return cards.filter((c) => behind(c.source) && behind(c.heard));
}

/** The nearest line from which hidden questions can be seen, or null when none are waiting further on. */
export function nextStop(b: Book, cards: Card[], at: Pos): number | null {
  const here = lineNo(b, at);
  const lines = cards.flatMap((c) => {
    const spots = [placeOf(b, c.source), placeOf(b, c.heard)];
    return spots.every((p) => p !== null) ? [Math.max(...spots.map((p) => lineNo(b, p!)))] : [];
  }).filter((n) => n > here);
  return lines.length ? Math.min(...lines) : null;
}

/** Fewer lines than this hold nothing worth asking about. */
export const ENOUGH = 6;
export const heardEnough = (b: Book, at: Pos) => lineNo(b, at) >= Math.min(ENOUGH, totalLines(b));

/** Due now, longest waiting first, and the rest in the order they come back. */
export function split(cards: Card[], now: number): { due: Card[]; later: Card[] } {
  const order = [...cards].sort((a, b) => a.due - b.due);
  return { due: order.filter((c) => c.due <= now), later: order.filter((c) => c.due > now) };
}

/** How many questions the listener could answer right now. */
export const waiting = (b: Book, cards: Card[], at: Pos, now: number) => split(inReach(b, cards, at), now).due.length;

/** "in 10 minutes", "in 1 day". */
export function wait(due: number, now: number): string {
  const left = due - now;
  if (left <= 0) return "now";
  const [n, unit] = left < 59.5 * MIN ? [Math.max(1, Math.round(left / MIN)), "minute"] : left < 23.5 * 60 * MIN ? [Math.round(left / (60 * MIN)), "hour"] : [Math.round(left / DAY), "day"];
  return `in ${n} ${unit}${n === 1 ? "" : "s"}`;
}
