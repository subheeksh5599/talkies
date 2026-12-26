"use client";

// The stage: one audio element and one state for every dashboard page, so the drama keeps playing
// while the listener moves between Perform, Ask, Remember, Cast, Voices and Library.

import { create } from "zustand";
import { clampPos, hasSpoken, heardText, langName, lineNo, lineText, NARRATOR, nameOf, posOf, recast as recastBook, segAt, slim, step, voiceFor, voiceOf, type Pos } from "./book";
import { prepare, savePhoto } from "./photos";
import { answered, inReach, placeOf, split, spotOf, type Card, type Mark } from "./recall";
import { loadBooks, loadCards, loadChats, loadCurrent, loadPlaces, newId, saveBooks, saveCards, saveChats, saveCurrent, savePlaces, type Cards, type Chats, type Turn } from "./store";
import type { Book, CastMember, Emotion, Lang, Page, Segment, Voice } from "./types";

export const SAMPLE = "sample-ma";
const SILENT = "data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYzLjEuMTAxAAAAAAAAAAAAAAD/84TAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAACoABtbW1tbW1tbW1tbW1tbW1tbW1tkpKSkpKSkpKSkpKSkpKSkpKSkpK2tra2tra2tra2tra2tra2tra2ttvb29vb29vb29vb29vb29vb29vb//////////////////////////8AAAAATGF2YzYzLjEuAAAAAAAAAAAAAAAAJARQAAAAAAAAAqC9PynlAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/80TEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy7/80TEUwAAA0gAAAAAMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy7/80TEpgAAA0gAAAAAMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80TErAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80TErAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=";

export type StepRow = { key: string; label: string; done?: boolean; ms?: number };
/** Anything playing that is not the script itself. */
export type Clip = { kind: "answer" | "question" | "voice" | "recap" | "line"; key: string; label: string; speaker: string; text: string };
export type Failure = { text: string; step?: string };
/** How the last answer on the Remember page went. */
export type Verdict = { card: string; said: string; mark: Mark; a: string; lang: Lang; emotion: Emotion; voice: string; hinted: boolean };
/** After a first miss: what was said, and the line before the answer, which plays as the hint. */
export type Hint = { card: string; said: string; at: Pos };

type State = {
  ready: boolean;
  books: Book[];
  bookId: string | null;
  listen: Lang;
  pos: Pos;
  playing: boolean;
  loading: boolean;
  clip: Clip | null;
  url: string | null; // what the audio element holds, for the waveform
  steps: StepRow[] | null;
  asking: boolean;
  failure: Failure | null;
  recap: string | null;
  chats: Chats;
  cards: Cards;
  quizzing: "writing" | "marking" | null;
  verdict: Verdict | null;
  hint: Hint | null;
  newHere: boolean; // this book was opened with no saved place
};

export const useStage = create<State>(() => ({
  ready: false, books: [], bookId: null, listen: "hi-IN", pos: { page: 0, seg: 0 }, playing: false, loading: false,
  clip: null, url: null, steps: null, asking: false, failure: null, recap: null, chats: {},
  cards: {}, quizzing: null, verdict: null, hint: null, newHere: false,
}));

const get = useStage.getState;
const set = useStage.setState;
export const currentBook = (s: State) => s.books.find((b) => b.id === s.bookId) ?? null;
export const chatKey = (book: string, who: string) => `${book}:${who}`;

let audio: HTMLAudioElement | null = null;
let sample: Book | null = null;
let token = 0;
let unlocked = false;
const lines = new Map<string, Promise<string>>();

export const audioEl = () => audio;

// ---------- failures ----------
type ApiError = { error: string; step?: string };
type StepError = Error & { step?: string };
const err = (message: string, at?: string): StepError => Object.assign(new Error(message), { step: at });

async function check(res: Response): Promise<Response> {
  if (res.ok) return res;
  const e: ApiError = await res.json().catch(() => ({ error: `The server answered ${res.status}.` }));
  throw err(e.error, e.step);
}

async function post(path: string, body: FormData | object): Promise<Response> {
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: form ? undefined : { "Content-Type": "application/json" }, body: form ? body : JSON.stringify(body) });
  } catch {
    throw err("Couldn't reach the server. Check your connection and try again.");
  }
  return check(res);
}

const json = async <T,>(path: string, body: FormData | object) => (await (await post(path, body)).json()) as T;
const report = (e: unknown) => set({ failure: { text: (e as Error).message, step: (e as StepError).step } });
export const clearFailure = () => set({ failure: null });

// ---------- saving ----------
function putBooks(books: Book[]) {
  set({ books });
  if (!saveBooks(books.filter((b) => b.id !== SAMPLE || b.touched || b.pages.length > 1))) {
    set({ failure: { text: "This device is out of storage. The change works now but won't survive a reload. Remove a book to make room." } });
  }
}

const putBook = (b: Book) => {
  const next: Book = { ...b, touched: true };
  const { books } = get();
  putBooks(books.some((x) => x.id === b.id) ? books.map((x) => (x.id === b.id ? next : x)) : [next, ...books]);
  return next;
};

function putCards(book: string, list: Card[]) {
  const cards = { ...get().cards, [book]: list };
  if (!list.length) delete cards[book];
  set({ cards });
  if (!saveCards(cards)) set({ failure: { text: "This device is out of storage, so these questions won't come back after a reload. Remove a book to make room." } });
}

function remember() {
  const { bookId, pos, listen } = get();
  if (bookId) savePlaces({ ...loadPlaces(), [bookId]: { pos, listen } });
}

// ---------- boot ----------
export async function boot() {
  if (audio) return;
  audio = new Audio();
  audio.preload = "auto";
  const saved = loadBooks();
  sample = await fetch("/sample/ma/book.json").then((r) => (r.ok ? (r.json() as Promise<Book>) : null)).catch(() => null);
  const books = [...saved];
  if (sample && !books.some((b) => b.id === SAMPLE)) books.push(sample);
  const cur = loadCurrent();
  const pick = books.find((b) => b.id === cur) ?? books.find((b) => b.id === SAMPLE) ?? books[0];
  set({ books, chats: loadChats(), cards: loadCards(), ready: true });
  if (pick) openBook(pick.id);
}

// iOS Safari only lets an element play after an await if it first played inside a tap.
export function unlock() {
  if (!audio || unlocked) return;
  unlocked = true;
  audio.src = SILENT;
  audio.play().catch(() => {});
}

// ---------- sound ----------
const speech = async (text: string, v: Voice, lang: Lang, emotion: Emotion) =>
  URL.createObjectURL(await (await post("/api/speak", { text, voice: v.voice, lang, emotion, pitch: v.pitch })).blob());

function cached(text: string, v: Voice, lang: Lang, emotion: Emotion): Promise<string> {
  const key = [v.voice, v.pitch, lang, emotion, text].join("|");
  let p = lines.get(key);
  if (!p) {
    p = speech(text, v, lang, emotion);
    p.catch(() => lines.delete(key));
    lines.set(key, p);
  }
  return p;
}

function lineUrl(b: Book, p: Pos, lang: Lang): Promise<string> {
  const s = segAt(b, p)!;
  if (s.audio && lang === b.lang) return Promise.resolve(s.audio);
  const v = voiceOf(b, s.speaker, lang);
  if (!v) return Promise.reject(err(`Nobody is cast for ${langName(lang)} yet.`, "cast"));
  return cached(lineText(b, b.pages[p.page], p.seg, lang), v, lang, s.emotion);
}

async function sound(mine: number, url: string, onEnd: () => void) {
  const a = audio!;
  a.src = url;
  set({ url });
  a.onended = () => { if (mine === token) onEnd(); };
  try {
    await a.play();
  } catch (e) {
    if (mine === token && (e as Error).name !== "AbortError") throw e;
  }
}

function stopped(mine: number, e: unknown) {
  if (mine !== token) return;
  set({ playing: false });
  if ((e as Error).name !== "NotAllowedError") report(e);
}

export async function playAt(p: Pos) {
  const b = currentBook(get());
  if (!audio || !b || !segAt(b, p)) return;
  const mine = ++token;
  audio.pause();
  set({ pos: p, playing: true, loading: true, failure: null, clip: null });
  remember();
  try {
    const lang = get().listen;
    const url = await lineUrl(b, p, lang);
    if (mine !== token) return;
    // warm the next three lines while this one plays
    let q: Pos | null = p;
    for (let k = 0; k < 3 && q; k++) {
      q = step(b, q, 1);
      if (q) lineUrl(b, q, lang).catch(() => {});
    }
    await sound(mine, url, () => {
      const now = currentBook(get());
      const n = now && step(now, p, 1);
      if (n) playAt(n);
      else set({ playing: false });
    });
  } catch (e) {
    stopped(mine, e);
  } finally {
    if (mine === token) set({ loading: false });
  }
}

/** Move the reading position without playing. */
export function goTo(p: Pos) {
  const b = currentBook(get());
  if (!b || !segAt(b, p)) return;
  pause();
  set({ pos: p, clip: null, url: null });
  remember();
}

/** Play something that is not the script. The reading position stays where it is. */
export async function playClip(clip: Clip, url: string | (() => Promise<string>), after?: () => void) {
  if (!audio) return;
  const mine = ++token;
  audio.pause();
  set({ clip, playing: true, loading: true, failure: null });
  try {
    const u = typeof url === "string" ? url : await url();
    if (mine !== token) return;
    await sound(mine, u, () => {
      set({ playing: false, clip: null, url: null });
      after?.();
    });
  } catch (e) {
    stopped(mine, e);
    if (mine === token) set({ clip: null });
  } finally {
    if (mine === token) set({ loading: false });
  }
}

export function pause() {
  token++;
  audio?.pause();
  set({ playing: false, loading: false });
}

export function toggle() {
  const s = get();
  if (s.playing) return pause();
  unlock();
  const a = audio;
  // resume mid-clip or mid-line, else start the current line
  if (a && s.url && a.src && !a.src.startsWith("data:") && !a.ended && a.currentTime > 0) {
    const mine = ++token;
    const p = s.pos;
    a.onended = () => {
      if (mine !== token) return;
      if (s.clip) return set({ playing: false, clip: null, url: null });
      const b = currentBook(get());
      const n = b && step(b, p, 1);
      if (n) playAt(n);
      else set({ playing: false });
    };
    set({ playing: true });
    a.play().catch((e) => stopped(mine, e));
    return;
  }
  playAt(s.pos);
}

export function skip(by: 1 | -1) {
  const s = get();
  const b = currentBook(s);
  const n = b && step(b, s.pos, by);
  if (!n) return;
  unlock();
  playAt(n);
}

// ---------- shelf ----------
export function openBook(id: string) {
  const b = get().books.find((x) => x.id === id);
  if (!b) return;
  if (audio) pause();
  const place = loadPlaces()[id];
  const listen = place && (place.listen === b.lang || b.pages.some((p) => p.translated?.[place.listen])) ? place.listen : b.lang;
  set({ bookId: id, listen, pos: clampPos(b, place?.pos), recap: null, clip: null, url: null, failure: null, verdict: null, hint: null, newHere: !place });
  saveCurrent(id);
}

export function renameBook(id: string, title: string) {
  const b = get().books.find((x) => x.id === id);
  const t = title.trim().slice(0, 120);
  if (b && t && t !== b.title) putBook({ ...b, title: t });
}

/** Removes the book, or puts the sample back as it shipped. Returns an undo. */
export function removeBook(id: string): () => void {
  const { books, bookId, chats, cards } = get();
  const next = id === SAMPLE && sample ? books.map((b) => (b.id === SAMPLE ? sample! : b)) : books.filter((b) => b.id !== id);
  const left = Object.fromEntries(Object.entries(chats).filter(([k]) => !k.startsWith(`${id}:`)));
  putBooks(next);
  set({ chats: left });
  saveChats(left);
  putCards(id, []);
  if (bookId === id && next[0]) openBook(next.some((b) => b.id === id) ? id : next[0].id);
  return () => {
    putBooks(books);
    set({ chats });
    saveChats(chats);
    putCards(id, cards[id] ?? []);
    if (bookId) openBook(bookId);
  };
}

export function removePage(id: string, index: number): (() => void) | null {
  const { books } = get();
  const b = books.find((x) => x.id === id);
  if (!b || b.pages.length < 2) return null;
  putBook({ ...b, pages: b.pages.filter((_, i) => i !== index) });
  openBook(id);
  return () => {
    putBooks(books);
    openBook(id);
  };
}

// ---------- casting ----------
export function recast(speaker: string, voice: string) {
  const s = get();
  const b = currentBook(s);
  if (!b) return;
  const before = b;
  pause();
  set({ url: null, clip: null });
  putBook(recastBook(b, speaker, s.listen, { voice, confidence: 0, pitch: 0, manual: true }));
  return () => putBook(before);
}

/** Hear a voice read the line the listener is on, in the language they listen in. */
export function audition(voice: string, speaker = NARRATOR) {
  const s = get();
  const b = currentBook(s);
  const seg = b && segAt(b, s.pos);
  if (!b || !seg) return;
  unlock();
  const full = lineText(b, b.pages[s.pos.page], s.pos.seg, s.listen);
  const text = full.length > 140 ? full.slice(0, 140).replace(/\s+\S*$/, "") : full;
  playClip({ kind: "voice", key: voice, label: "Audition", speaker, text }, () => cached(text, { voice, confidence: 0, pitch: 0 }, s.listen, seg.emotion));
}

function playLine(b: Book, at: Pos, key: string) {
  const { listen } = get();
  unlock();
  playClip({ kind: "line", key, label: `Line ${lineNo(b, at)}`, speaker: segAt(b, at)!.speaker, text: lineText(b, b.pages[at.page], at.seg, listen) }, () => lineUrl(b, at, listen));
}

/** Play one of a role's own lines without moving the reading position. */
export function hearRole(speaker: string) {
  const b = currentBook(get());
  if (!b) return;
  const own = b.pages.flatMap((p, page) => p.segments.flatMap((x, seg) => (x.speaker === speaker ? [{ page, seg, n: x.text.length }] : [])));
  // a line long enough to judge the voice by
  const at = own.find((x) => x.n >= 24 && x.n <= 160) ?? own[0];
  if (at) playLine(b, at, speaker);
}

// ---------- listen in another language ----------
async function translate(b: Book, lang: Lang, pages: number[]): Promise<Book> {
  let now = b;
  for (const i of pages) {
    const page = now.pages[i];
    if (lang === now.lang || page.translated?.[lang]) continue;
    const r = await json<{ texts: string[]; narrator: Voice; picks: Record<string, Voice> }>("/api/translate", {
      texts: page.segments.map((s) => s.text), from: now.lang, to: lang, cast: now.cast, opening: now.pages[0].text.slice(0, 400),
    });
    // merge into the newest copy: the listener may have changed the book meanwhile
    const fresh = get().books.find((x) => x.id === b.id) ?? now;
    now = putBook({
      ...fresh,
      narrator: { ...fresh.narrator, [lang]: fresh.narrator[lang] ?? r.narrator },
      cast: fresh.cast.map((c) => (c.voices[lang] || !r.picks[c.id] ? c : { ...c, voices: { ...c.voices, [lang]: r.picks[c.id] } })),
      pages: fresh.pages.map((p) => (p.id === page.id ? { ...p, translated: { ...p.translated, [lang]: r.texts } } : p)),
    });
  }
  return now;
}

export async function listenIn(lang: Lang) {
  const { pos, listen } = get();
  const b = currentBook(get());
  if (!b || lang === listen) return;
  unlock();
  const was = get().playing;
  pause();
  set({ clip: null, url: null, recap: null, failure: null });
  if (lang === b.lang || b.pages[pos.page].translated?.[lang]) {
    set({ listen: lang });
    remember();
  } else {
    set({ steps: [{ key: "translate", label: `Translating page ${pos.page + 1} into ${langName(lang)} and recasting every role` }] });
    try {
      await translate(b, lang, [pos.page]);
      set({ listen: lang, steps: null });
      remember();
    } catch (e) {
      set({ steps: null });
      return report(e);
    }
  }
  if (was) playAt(get().pos);
  // the other pages follow in the background
  translate(currentBook(get())!, lang, b.pages.map((_, i) => i)).catch(() => {});
}

// ---------- add a page ----------
/** A visitor's own photo doesn't belong in the sample, so unless they say otherwise it starts a book. */
export const startsNewBook = (b: Book | null) => !b || b.id === SAMPLE;

export async function addPage(file: Blob, asNewBook: boolean) {
  if (get().steps) return;
  unlock();
  pause();
  set({
    failure: null, recap: null, clip: null, url: null,
    steps: [
      { key: "read", label: "Reading the page" },
      { key: "direct", label: "Directing every line" },
      { key: "cast", label: "Casting voices" },
      { key: "voice", label: "First line on air" },
    ],
  });
  const mark = (key: string, ms: number) => set((s) => ({ steps: s.steps?.map((x) => (x.key === key ? { ...x, done: true, ms } : x)) ?? null }));
  try {
    const t0 = performance.now();
    const photo = await prepare(file);
    const form = new FormData();
    form.append("file", photo, photo.type === "application/pdf" ? "page.pdf" : "page.jpg");
    const current = asNewBook ? null : currentBook(get());
    if (current) form.append("language", current.lang);
    const read = await json<{ paragraphs: string[]; lang: Lang }>("/api/read", form);
    const readMs = Math.round(performance.now() - t0);
    mark("read", readMs);

    const target: Book = current ?? {
      id: newId(), title: read.paragraphs.join(" ").split(/\s+/).slice(0, 5).join(" ") + "…", lang: read.lang, narrator: {}, cast: [], pages: [],
    };
    const d = await json<{ segments: Segment[]; newCast: CastMember[]; narrator: Voice; timings: { directMs: number; castMs: number } }>("/api/direct", {
      paragraphs: read.paragraphs, lang: target.lang, cast: target.cast, narrator: target.narrator[target.lang], previous: target.pages.at(-1)?.text ?? "",
    });
    if (!d.segments.length) throw err("No lines to perform on that page. Try a page with running text.", "director");
    mark("direct", d.timings.directMs);
    mark("cast", d.timings.castMs);

    const page: Page = {
      id: newId(), text: read.paragraphs.join("\n\n"), segments: d.segments, addedAt: Date.now(),
      timings: { readMs, directMs: d.timings.directMs, castMs: d.timings.castMs },
    };
    if (photo.type !== "application/pdf") await savePhoto(page.id, photo);
    let book = putBook({
      ...target, narrator: { ...target.narrator, [target.lang]: d.narrator }, cast: [...target.cast, ...d.newCast], pages: [...target.pages, page],
      nextImage: undefined,
    });
    const lang = current ? get().listen : book.lang;
    if (lang !== book.lang) book = await translate(book, lang, [book.pages.length - 1]);
    const at = { page: book.pages.length - 1, seg: 0 };
    set({ bookId: book.id, listen: lang, pos: at });
    saveCurrent(book.id);
    remember();
    await lineUrl(book, at, lang);
    mark("voice", Math.round(performance.now() - t0));
    playAt(at);
    setTimeout(() => set({ steps: null }), 1200);
    return true;
  } catch (e) {
    set({ steps: null });
    report(e);
    return false;
  }
}

/** The sample ships with the photo of its next page, so anyone can watch a page being performed live. */
export async function performNextSample() {
  const b = currentBook(get());
  if (!b?.nextImage) return;
  unlock();
  const res = await fetch(b.nextImage).catch(() => null);
  if (!res?.ok) return set({ failure: { text: "Couldn't load the next sample page." } });
  await addPage(await res.blob(), false);
}

// ---------- previously on ----------
export async function playRecap() {
  const s = get();
  const b = currentBook(s);
  if (!b) return;
  unlock();
  pause();
  const lang = s.listen;
  const at = s.pos;
  set({ failure: null, clip: null, url: null, steps: [{ key: "recap", label: "Writing the story so far" }] });
  try {
    const story = heardText(b, at);
    const r = await json<{ text: string }>("/api/recap", { story, lang, title: b.title });
    const v = b.narrator[lang];
    if (!v) throw err(`No narrator is cast for ${langName(lang)} yet.`, "cast");
    set({ recap: r.text, steps: null });
    playClip({ kind: "recap", key: "recap", label: "Previously on", speaker: NARRATOR, text: r.text }, () => speech(r.text, v, lang, "warm"), () => playAt(at));
  } catch (e) {
    set({ steps: null });
    report(e);
  }
}
export const closeRecap = () => {
  if (get().clip?.kind === "recap") {
    pause();
    set({ clip: null, url: null });
  }
  set({ recap: null });
};

// ---------- ask a character ----------
type Answer = { question: string; questionLang: Lang; answer: string; emotion: Emotion; voice: string; model: string; audio: string; ms: Record<string, number> };
const answers = new Map<string, string>();

function keepAudio(voice: string, text: string, base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  answers.set(voice + text, URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" })));
}

export async function ask(who: string, at: Pos, question: string | Blob): Promise<boolean> {
  const s = get();
  const b = currentBook(s);
  if (!b || s.asking) return false;
  if (!hasSpoken(b, who, at)) {
    set({ failure: { text: `${nameOf(b, who)} hasn't spoken yet at line ${lineNo(b, at)}.` } });
    return false;
  }
  unlock();
  pause();
  set({ asking: true, failure: null, clip: null, url: null });
  const key = chatKey(b.id, who);
  try {
    const line = lineNo(b, at);
    // only turns from this same line: later ones would spoil, earlier ones make them repeat "I don't know"
    const history = (s.chats[key] ?? []).filter((t) => t.line === line).slice(-6).map(({ q, a }) => ({ q, a }));
    const form = new FormData();
    form.append("payload", JSON.stringify({ book: slim(b), at, character: who, listen: s.listen, history }));
    if (typeof question === "string") form.append("question", question);
    else form.append("audio", question, "question");
    const r = await json<Answer>("/api/ask", form);
    const turn: Turn = { q: r.question, a: r.answer, lang: r.questionLang, emotion: r.emotion, voice: r.voice, line, ms: r.ms };
    const chats = { ...get().chats, [key]: [...(get().chats[key] ?? []), turn].slice(-40) };
    set({ chats });
    saveChats(chats);
    keepAudio(turn.voice, turn.a, r.audio);
    replay(who, turn);
    return true;
  } catch (e) {
    report(e);
    return false;
  } finally {
    set({ asking: false });
  }
}

export function replay(who: string, t: Pick<Turn, "a" | "lang" | "emotion" | "voice">) {
  unlock();
  const have = answers.get(t.voice + t.a);
  playClip({ kind: "answer", key: t.a, label: "Answer", speaker: who, text: t.a }, have ?? (() => cached(t.a, { voice: t.voice, confidence: 0, pitch: 0 }, t.lang, t.emotion)));
}

export function clearChat(who: string) {
  const { chats, bookId } = get();
  if (!bookId) return;
  const next = { ...chats };
  delete next[chatKey(bookId, who)];
  set({ chats: next });
  saveChats(next);
  return () => {
    set({ chats });
    saveChats(chats);
  };
}

// ---------- remember ----------
/** The open book's questions that this position may show. */
const cardsHere = (s: State, b: Book) => inReach(b, s.cards[b.id] ?? [], s.pos);

export function hearCard(card: Card) {
  const s = get();
  const b = currentBook(s);
  const v = b && voiceFor(b, card.asker, card.lang, s.listen);
  if (!v) return;
  unlock();
  playClip({ kind: "question", key: card.id, label: "Question", speaker: card.asker, text: card.question }, () => cached(card.question, v, card.lang, "warm"));
}

/** Hear one line again. The reading position stays, so no question slips out of reach. */
export function hearLine(at: Pos) {
  const b = currentBook(get());
  if (b && segAt(b, at)) playLine(b, at, `${at.page}-${at.seg}`);
}

/** Have the people in the book write new questions about what has been heard, and ask the first one. */
export async function writeCards() {
  const s = get();
  const b = currentBook(s);
  if (!b || s.quizzing) return;
  unlock();
  pause();
  set({ quizzing: "writing", verdict: null, hint: null, failure: null, clip: null, url: null });
  const { pos: at, listen: lang } = s;
  try {
    // only questions this position may show: the others would tell the model what comes later
    const had = cardsHere(s, b).map((c) => c.question);
    const r = await json<{ questions: { asker: string; question: string; answer: string; line: number }[] }>("/api/quiz", { book: slim(b), at, listen: lang, had });
    if (!get().books.some((x) => x.id === b.id)) return; // removed meanwhile
    const fresh = r.questions.map(({ asker, question, answer, line }): Card => ({ id: newId(), asker, question, answer, lang, source: spotOf(b, posOf(b, line)), heard: spotOf(b, at), step: 0, due: 0 }));
    putCards(b.id, [...(get().cards[b.id] ?? []), ...fresh]);
    if (get().bookId === b.id) nextCard();
  } catch (e) {
    report(e);
  } finally {
    set({ quizzing: null });
  }
}

/** Leave the last verdict and ask the next question that is due. */
export function nextCard() {
  const s = get();
  const b = currentBook(s);
  set({ verdict: null, hint: null });
  const next = b && split(cardsHere(s, b), Date.now()).due[0];
  if (next) hearCard(next);
}

/** Mark an answer. The first miss plays the line before the answer as a hint and leaves the question open. */
export async function answerCard(card: Card, said: string | Blob): Promise<boolean> {
  const s = get();
  const b = currentBook(s);
  const source = b && placeOf(b, card.source);
  if (!b || !source || s.quizzing) return false;
  unlock();
  pause();
  set({ quizzing: "marking", failure: null, clip: null, url: null });
  try {
    const { asker, question, answer } = card;
    const line = lineNo(b, source);
    const hinted = s.hint?.card === card.id;
    const tryAgain = !hinted && line > 1;
    const form = new FormData();
    form.append("payload", JSON.stringify({ book: slim(b), at: s.pos, card: { asker, question, answer, line }, asked: card.lang, listen: s.listen, tryAgain }));
    if (typeof said === "string") form.append("answer", said);
    else form.append("audio", said, "answer");
    const r = await json<{ said: string; lang: Lang; mark: Mark; reply?: string; emotion: Emotion; voice: string; audio: string }>("/api/mark", form);
    if (r.reply === undefined) {
      if (get().bookId !== b.id) return true;
      const before = posOf(b, line - 1);
      set({ hint: { card: card.id, said: r.said, at: before } });
      playLine(b, before, card.id);
      return true;
    }
    // remembered only with a hint: the question repeats its wait
    const counts = hinted && r.mark === "right" ? "partly" : r.mark;
    putCards(b.id, (get().cards[b.id] ?? []).map((c) => (c.id === card.id ? answered(c, counts, Date.now()) : c)));
    if (get().bookId !== b.id) return true;
    const verdict: Verdict = { card: card.id, said: r.said, mark: r.mark, a: r.reply, lang: r.lang, emotion: r.emotion, voice: r.voice, hinted };
    set({ verdict, hint: null });
    keepAudio(r.voice, r.reply, r.audio);
    replay(asker, verdict);
    return true;
  } catch (e) {
    report(e);
    return false;
  } finally {
    set({ quizzing: null });
  }
}
