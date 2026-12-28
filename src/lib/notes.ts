// The listener's own notes, each kept beside the line it was made at.

import { lineNo, lineText, nameOf, pageNo, segAt } from "./book";
import { placeOf, type Spot } from "./recall";
import type { Book, Lang } from "./types";

export type Note = {
  id: string;
  text: string;
  heard?: string; // word for word, when it was spoken
  at: Spot;
  made: number;
};

/** In the order of the story. Notes from a page that was removed come last. */
export function inOrder(b: Book, notes: Note[]): Note[] {
  const line = (n: Note) => {
    const p = placeOf(b, n.at);
    return p ? lineNo(b, p) : Infinity;
  };
  return [...notes].sort((x, y) => (line(x) === line(y) ? x.made - y.made : line(x) - line(y)));
}

/** All notes as plain text, each under the line it belongs to. */
export function asText(b: Book, notes: Note[], lang: Lang): string {
  const parts = inOrder(b, notes).map((n) => {
    const p = placeOf(b, n.at);
    const seg = p && segAt(b, p);
    return seg ? `Page ${pageNo(b, p.page)}, ${nameOf(b, seg.speaker)}: "${lineText(b, b.pages[p.page], p.seg, lang)}"\n${n.text}` : n.text;
  });
  return [b.title, ...parts].join("\n\n") + "\n";
}
