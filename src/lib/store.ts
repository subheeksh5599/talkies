// Browser-side store: books live in localStorage on the listener's device.

import type { Book } from "./types";

const KEY = "talkies:books:v1";
const CURRENT = "talkies:current:v1";

export function loadBooks(): Book[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Book[]) : [];
  } catch {
    return [];
  }
}

export function saveBooks(books: Book[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(books));
  } catch {
    // Storage full: keep playing, the book just won't survive a reload.
  }
}

export function loadCurrent(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CURRENT);
}

export function saveCurrent(id: string) {
  localStorage.setItem(CURRENT, id);
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
