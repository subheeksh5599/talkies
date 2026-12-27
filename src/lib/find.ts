// Free books to read, from Wikisource: a library of public-domain and freely licensed texts with an
// edition in every language Talkies speaks. The browser asks it directly; nothing passes through our server.

import { textOf } from "./markup";
import type { Lang } from "./types";

export type Found = { lang: Lang; title: string };

export const SITE: Record<Lang, string> = {
  "hi-IN": "hi", "en-IN": "en", "bn-IN": "bn", "ta-IN": "ta", "te-IN": "te", "mr-IN": "mr", "kn-IN": "kn", "ml-IN": "ml", "gu-IN": "gu", "pa-IN": "pa", "od-IN": "or",
};

async function api<T>(lang: Lang, params: Record<string, string>): Promise<T> {
  const url = `https://${SITE[lang]}.wikisource.org/w/api.php?${new URLSearchParams({ ...params, format: "json", formatversion: "2", origin: "*" })}`;
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new Error("Couldn't reach the free library. Check your connection and try again.");
  }
  if (!res.ok) throw new Error("The free library is busy. Try again in a moment.");
  return res.json() as Promise<T>;
}

/** "Book/Part/Chapter" is how Wikisource files a chapter. */
export const leaf = (title: string) => title.split("/").at(-1)!.trim();
export const parent = (title: string) => title.split("/").slice(0, -1).join(", ");

export async function searchBooks(lang: Lang, query: string): Promise<Found[]> {
  const r = await api<{ query?: { search: { title: string }[] } }>(lang, { action: "query", list: "search", srsearch: query, srnamespace: "0", srlimit: "12" });
  const hits = (r.query?.search ?? []).map((x) => ({ lang, title: x.title }));
  // whole works first, their chapters after
  return hits.sort((a, b) => Number(a.title.includes("/")) - Number(b.title.includes("/")));
}

/** Chapters linked from a book's own page, in the order they are printed there. */
export function chaptersIn(book: string, linked: string[]): string[] {
  const own = [...new Set(linked)].filter((t) => t.startsWith(`${book}/`));
  // a volume that has chapters of its own is only a heading
  return own.filter((t) => !own.some((o) => o.startsWith(`${t}/`)));
}

/** Some titles only list the editions of a book. Follow the first one. */
export async function openText(lang: Lang, title: string, followed = false): Promise<{ title: string; chapters: string[]; paragraphs: string[] }> {
  const r = await api<{ parse?: { title: string; text: string; categories: { category: string }[] } }>(lang, { action: "parse", page: title, prop: "text|categories", redirects: "1", disableeditsection: "1" });
  if (!r.parse) throw new Error("That text isn't in the free library any more.");
  const doc = new DOMParser().parseFromString(r.parse.text, "text/html");
  const linked = [...doc.querySelectorAll("a[title]:not(.new)")].map((a) => a.getAttribute("title")!);
  if (!followed && r.parse.categories.some((c) => /^(Versions|Disambiguation)_pages$/.test(c.category))) {
    const edition = linked.find((t) => t.startsWith(`${title} (`));
    if (edition) return openText(lang, edition, true);
  }
  return { title: r.parse.title, chapters: chaptersIn(r.parse.title, linked), paragraphs: textOf(doc) };
}

export const pageUrl = (lang: Lang, title: string) => `https://${SITE[lang]}.wikisource.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
