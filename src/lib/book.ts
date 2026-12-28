// Pure rules about books and reading positions. No browser, no network.

import { LANGS, type Book, type Emotion, type Lang, type Page, type Segment, type Voice } from "./types";

export const NARRATOR = "narrator";
export type Pos = { page: number; seg: number };

export const MOOD: Record<Emotion, string> = {
  calm: "calm", warm: "warm", tender: "tender", joy: "joyful", excited: "excited", sad: "sad",
  fear: "afraid", anger: "angry", menace: "menacing", whisper: "whispering", pain: "in pain",
};

export const langName = (l: Lang) => LANGS.find((x) => x.code === l)?.name ?? l;
export const tag = (l: Lang) => (l === "od-IN" ? "or" : l.slice(0, 2));

export const totalLines = (b: Book) => b.pages.reduce((n, p) => n + p.segments.length, 0);

/** The number printed beside a page: its place in the whole book, not in the part performed so far. */
export const pageNo = (b: Book, i: number) => b.pages[i]?.no ?? i + 1;

/** Pages in the whole book. Unknown while chapters are still to be fetched. */
export const pageTotal = (b: Book) => (b.rest ? b.rest.total : pageNo(b, b.pages.length - 1));

/** Can a whole book go straight to this page? Only forwards: the pages it passes over stay unheard. */
export const canJump = (b: Book, no: number) => !!b.rest?.total && Number.isInteger(no) && no > b.rest.next && no <= b.rest.total;

/**
 * After a skip the story may have moved on to other people, or be another story altogether. Only those heard
 * since then, or named on the new page, are offered as its speakers. Undefined when nothing was skipped.
 */
export function present(b: Book, text: string, skipped: boolean): string[] | undefined {
  const from = skipped ? b.pages.length : b.pages.findLastIndex((p) => p.skipped);
  if (from < 0) return undefined;
  const heard = new Set(b.pages.slice(from).flatMap((p) => p.segments.map((s) => s.speaker)));
  return b.cast.filter((c) => heard.has(c.id) || text.includes(c.name)).map((c) => c.id);
}

/** A newcomer who shares an id with someone already cast is a different person, so gets an id of their own. */
export function apart<T extends { id: string }>(newCast: T[], segments: Segment[], known: string[]): { newCast: T[]; segments: Segment[] } {
  const used = new Set([...known, ...newCast.map((c) => c.id)]);
  const ids = new Map<string, string>();
  for (const { id } of newCast) {
    if (!known.includes(id)) continue;
    let n = 2;
    while (used.has(`${id}_${n}`)) n++;
    used.add(`${id}_${n}`);
    ids.set(id, `${id}_${n}`);
  }
  return { newCast: newCast.map((c) => ({ ...c, id: ids.get(c.id) ?? c.id })), segments: segments.map((s) => ({ ...s, speaker: ids.get(s.speaker) ?? s.speaker })) };
}

/** How much of the book is behind the listener, from 0 to 1. Unknown while its length is. */
export function progress(b: Book, at: Pos): number | null {
  const total = pageTotal(b);
  const lines = b.pages[at.page]?.segments.length;
  return total && lines ? Math.min(1, (pageNo(b, at.page) - 1 + (at.seg + 1) / lines) / total) : null;
}

/** Position to a line number counted from 1 across the whole book. */
export const lineNo = (b: Book, p: Pos) => b.pages.slice(0, p.page).reduce((n, x) => n + x.segments.length, 0) + p.seg + 1;

export function posOf(b: Book, line: number): Pos {
  let left = Math.max(1, Math.min(line, totalLines(b)));
  for (let page = 0; page < b.pages.length; page++) {
    const n = b.pages[page].segments.length;
    if (left <= n) return { page, seg: left - 1 };
    left -= n;
  }
  return { page: 0, seg: 0 };
}

export const segAt = (b: Book, p: Pos): Segment | undefined => b.pages[p.page]?.segments[p.seg];

export function step(b: Book, p: Pos, by: 1 | -1): Pos | null {
  const n = lineNo(b, p) + by;
  return n < 1 || n > totalLines(b) ? null : posOf(b, n);
}

/** A saved position can outlive the page it pointed at. */
export const clampPos = (b: Book, p?: Pos): Pos => (p && segAt(b, p) ? p : { page: 0, seg: 0 });

export const lineText = (b: Book, page: Page, i: number, lang: Lang) =>
  lang === b.lang ? page.segments[i].text : page.translated?.[lang]?.[i] ?? page.segments[i].text;

export function voiceOf(b: Book, speaker: string, lang: Lang): Voice | undefined {
  if (speaker !== NARRATOR) {
    const v = b.cast.find((c) => c.id === speaker)?.voices[lang];
    if (v) return v;
  }
  return b.narrator[lang];
}

/** A role's voice for a language nobody may be cast in yet: their voice there, else the one they already have. */
export function voiceFor(b: Book, speaker: string, lang: Lang, listen: Lang): Voice | null {
  const voices = speaker === NARRATOR ? b.narrator : b.cast.find((c) => c.id === speaker)?.voices;
  return voices?.[lang] ?? voices?.[listen] ?? voices?.[b.lang] ?? Object.values(voices ?? {})[0] ?? null;
}

export const nameOf = (b: Book, speaker: string) =>
  speaker === NARRATOR ? "Narrator" : b.cast.find((c) => c.id === speaker)?.name ?? speaker;

/** Has this character spoken by this position? Only then can they be asked anything. */
export const hasSpoken = (b: Book, id: string, at: Pos) =>
  b.pages.some((p, pi) => pi <= at.page && p.segments.some((s, si) => s.speaker === id && (pi < at.page || si <= at.seg)));

/** The words heard so far. Later lines are left out, for the same reason characters can't spoil the story. */
export const heardText = (b: Book, at: Pos) =>
  b.pages.slice(0, at.page + 1).map((p, i) => p.segments.slice(0, i === at.page ? at.seg + 1 : undefined).map((s) => s.text).join(" ")).join("\n\n");

/** Characters of story a recap needs. Any less and there is nothing to sum up. */
export const RECAP_MIN = 80;
export const canRecap = (story: string) => story.trim().length >= RECAP_MIN;

/** The first line spoken by someone other than the narrator. */
export function firstSpoken(b: Book): Pos | null {
  for (let page = 0; page < b.pages.length; page++) {
    const seg = b.pages[page].segments.findIndex((s) => b.cast.some((c) => c.id === s.speaker));
    if (seg >= 0) return { page, seg };
  }
  return null;
}

export const linesOf = (b: Book, speaker: string) =>
  b.pages.flatMap((p, page) => p.segments.flatMap((s, seg) => (s.speaker === speaker ? [{ page, seg, s }] : [])));

/** Give a role a new voice. The saved recording of the sample used the old one, so those lines go live. */
export function recast(b: Book, speaker: string, lang: Lang, voice: Voice): Book {
  return {
    ...b,
    narrator: speaker === NARRATOR ? { ...b.narrator, [lang]: voice } : b.narrator,
    cast: b.cast.map((c) => (c.id === speaker ? { ...c, voices: { ...c.voices, [lang]: voice } } : c)),
    pages: lang !== b.lang ? b.pages : b.pages.map((p) => ({ ...p, segments: p.segments.map((s) => (s.speaker === speaker ? { ...s, audio: undefined } : s)) })),
  };
}

export const persona = (id: string) => {
  const [name, , ...style] = id.split("_");
  const s = style.join(" ").replace("latenight", "late night");
  return { name: name[0].toUpperCase() + name.slice(1), style: s };
};

/** What the ask route needs, without translations or audio paths. */
export const slim = (b: Book): Book => ({
  ...b,
  pages: b.pages.map((p) => ({ id: p.id, text: "", addedAt: p.addedAt, segments: p.segments.map(({ speaker, emotion, text }) => ({ speaker, emotion, text })) })),
});
