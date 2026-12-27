// Cuts the text of a whole book into pages the size of a printed one, without changing a word.

export type Chapter = { title?: string; paragraphs: string[] };
export type TextPage = { chapter?: string; paragraphs: string[] };

/** Characters on a page. A printed page of a novel holds about this much. */
export const PAGE_CHARS = 1600;

/** Break a paragraph longer than a page after a sentence, or at a space when one sentence is that long. */
function cut(p: string, max: number): string[] {
  const out: string[] = [];
  let left = p;
  while (left.length > max) {
    const head = left.slice(0, max);
    const stop = Math.max(...["। ", "॥ ", ". ", "? ", "! ", "।", "” "].map((e) => head.lastIndexOf(e) + e.length - (head.includes(e) ? 0 : e.length + 1)));
    const at = stop > max * 0.3 ? stop : head.lastIndexOf(" ") > 0 ? head.lastIndexOf(" ") + 1 : max;
    out.push(left.slice(0, at).trim());
    left = left.slice(at);
  }
  if (left.trim()) out.push(left.trim());
  return out;
}

/** Every chapter starts on a new page. */
export function pagesOf(chapters: Chapter[], max = PAGE_CHARS): TextPage[] {
  const pages: TextPage[] = [];
  for (const c of chapters) {
    let now: string[] = [];
    let size = 0;
    const turn = () => {
      if (now.length) pages.push({ ...(c.title && { chapter: c.title }), paragraphs: now });
      now = [];
      size = 0;
    };
    for (const p of c.paragraphs.flatMap((x) => cut(x.replace(/\s+/g, " ").trim(), max)).filter(Boolean)) {
      if (size && size + p.length > max * 1.15) turn();
      now.push(p);
      size += p.length;
    }
    turn();
  }
  return pages;
}

/** Plain text: blank lines part paragraphs. Without any, every line is one. */
export function paragraphsOf(text: string): string[] {
  const t = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  return t.split(/\n\s*\n/.test(t) ? /\n\s*\n+/ : /\n+/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
}
