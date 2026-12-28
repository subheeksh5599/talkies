// Browser-side store: books, reading positions, conversations and questions live in localStorage on the listener's device.

import type { Pos } from "./book";
import type { Note } from "./notes";
import type { Card } from "./recall";
import type { Book, Emotion, Lang } from "./types";

const KEY = "talkies:books:v1";
const CURRENT = "talkies:current:v1";
const PLACES = "talkies:places:v1";
const CHATS = "talkies:chats:v1";
const CARDS = "talkies:cards:v1";
const NOTES = "talkies:notes:v1";
const SPEED = "talkies:speed:v1";

export const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

/** Where the listener stopped in each book, and the language they were listening in. */
export type Places = Record<string, { pos: Pos; listen: Lang }>;
export type Turn = { q: string; a: string; lang: Lang; emotion: Emotion; voice: string; line: number; ms?: Record<string, number> };
/** Keyed by `book:character`. */
export type Chats = Record<string, Turn[]>;
/** Questions to remember a book by, keyed by book. */
export type Cards = Record<string, Card[]>;
/** The listener's own notes, keyed by book. */
export type Notes = Record<string, Note[]>;

function read<T>(key: string, empty: T): T {
  if (typeof window === "undefined") return empty;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : empty;
  } catch {
    return empty;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // storage full: keep playing, the change just won't survive a reload
  }
}

export const loadBooks = () => read<Book[]>(KEY, []);
export const saveBooks = (books: Book[]) => write(KEY, books);
export const loadPlaces = () => read<Places>(PLACES, {});
export const savePlaces = (p: Places) => write(PLACES, p);
export const loadChats = () => read<Chats>(CHATS, {});
export const saveChats = (c: Chats) => write(CHATS, c);
export const loadCards = () => read<Cards>(CARDS, {});
export const saveCards = (c: Cards) => write(CARDS, c);

export const loadNotes = () => read<Notes>(NOTES, {});
export const saveNotes = (n: Notes) => write(NOTES, n);

export const loadSpeed = () => SPEEDS.find((s) => s === read<number>(SPEED, 1)) ?? 1;
export const saveSpeed = (s: number) => write(SPEED, s);

export function loadCurrent(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(CURRENT);
}

export function saveCurrent(id: string) {
  try {
    localStorage.setItem(CURRENT, id);
  } catch {}
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
