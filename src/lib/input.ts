// Checks on what the browser sends, shared by the routes that take a book and a reading position.

import { NextResponse } from "next/server";
import type { Pos } from "./book";
import { LANGS, type Book, type Lang } from "./types";

export const MAX_AUDIO = 4 * 1024 * 1024; // a 30 s phone recording is far smaller

export const bad = (error: string) => NextResponse.json({ error, step: "input" }, { status: 400 });
export const isLang = (l: unknown): l is Lang => LANGS.some((x) => x.code === l);

export const isBook = (b: unknown): b is Book => {
  const book = b as Book | undefined;
  return !!book && Array.isArray(book.pages) && Array.isArray(book.cast) && isLang(book.lang);
};

/** The position as whole numbers, or null when it is outside the book. */
export function positionIn(book: Book, at?: { page: unknown; seg: unknown }): Pos | null {
  const page = Math.trunc(Number(at?.page));
  const seg = Math.trunc(Number(at?.seg));
  return page >= 0 && page < book.pages.length && seg >= 0 && seg < (book.pages[page]?.segments?.length ?? 0) ? { page, seg } : null;
}
