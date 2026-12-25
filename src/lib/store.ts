// Browser-side store: books, reading positions and conversations live in localStorage on the listener's device.

import type { Pos } from "./book";
import type { Book, Emotion, Lang } from "./types";

const KEY = "talkies:books:v1";
const CURRENT = "talkies:current:v1";
const PLACES = "talkies:places:v1";
const CHATS = "talkies:chats:v1";

/** Where the listener stopped in each book, and the language they were listening in. */
export type Places = Record<string, { pos: Pos; listen: Lang }>;
export type Turn = { q: string; a: string; lang: Lang; emotion: Emotion; voice: string; line: number; ms?: Record<string, number> };
/** Keyed by `book:character`. */
export type Chats = Record<string, Turn[]>;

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
