// A book that has been opened but not performed yet: where its next page comes from, and how to fetch it.

import { openText, leaf, pageUrl, type Found } from "./find";
import { textOf } from "./markup";
import { pagesOf, paragraphsOf, type Chapter, type TextPage } from "./pages";
import { langsByScript } from "./script";
import { LANGS, type Lang } from "./types";

export type Content =
  | { kind: "text"; pages: TextPage[]; more?: { lang: Lang; titles: string[] } /* chapters still in the free library */ }
  | { kind: "pdf"; file: Blob }
  | { kind: "photos"; files: Blob[] };

/** Opened, waiting for the listener to say where to start. */
export type Draft = {
  title: string;
  lang: Lang | null; // null: found out from the first page
  source?: string;
  content: Content;
  total?: number; // pages, when known
  start?: number; // where to suggest beginning
  chapters?: { title: string; at: number }[]; // `at` is a page, or a place in the list of chapters still to fetch
};

/** One page to perform: words, or a picture still to be read. */
export type Fresh = { chapter?: string; paragraphs?: string[]; photo?: Blob };

const MB = 1024 * 1024;
const nameOf = (f: File) => f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "My book";
const guess = (text: string): Lang | null => langsByScript(text)[0] ?? null;

function textDraft(title: string, chapters: Chapter[], lang?: Lang | null, source?: string): Draft {
  const pages = pagesOf(chapters);
  if (!pages.length) throw new Error("There is no text in that book. If it is a scan, add it as a PDF or as photos.");
  const starts = pages.flatMap((p, at) => (p.chapter && p.chapter !== pages[at - 1]?.chapter ? [{ title: p.chapter, at }] : []));
  return { title, lang: lang ?? guess(pages.slice(0, 5).flatMap((p) => p.paragraphs).join(" ")), source, content: { kind: "text", pages }, total: pages.length, chapters: starts.length > 1 ? starts : undefined };
}

export const pasted = (text: string): Draft => {
  const paragraphs = paragraphsOf(text);
  return textDraft((paragraphs[0] ?? "").split(/\s+/).slice(0, 6).join(" ") || "My text", [{ paragraphs }]);
};

export async function fromLibrary({ lang, title, start, name }: Found & { start?: string; name?: string }): Promise<Draft> {
  const t = await openText(lang, title);
  const source = `From Wikisource: ${pageUrl(lang, t.title)}`;
  if (!t.chapters.length) return textDraft(name ?? leaf(t.title), [{ paragraphs: t.paragraphs }], lang, source);
  return {
    title: name ?? leaf(t.title), lang, source, content: { kind: "text", pages: [], more: { lang, titles: t.chapters } },
    start: Math.max(0, t.chapters.indexOf(`${t.title}/${start}`)),
    chapters: t.chapters.map((c, at) => ({ title: c.slice(t.title.length + 1).replaceAll("/", ", "), at })),
  };
}

async function epub(file: File): Promise<Draft> {
  const { unzipSync, strFromU8 } = await import("fflate");
  const zip = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => /\.(x?html?|xml|opf)$/i.test(f.name) && f.originalSize < 20 * MB });
  const xml = (path: string, type: DOMParserSupportedType) => {
    const bytes = zip[path];
    return bytes ? new DOMParser().parseFromString(strFromU8(bytes), type) : null;
  };
  const opfPath = xml("META-INF/container.xml", "application/xml")?.querySelector("rootfile")?.getAttribute("full-path");
  const opf = opfPath ? xml(opfPath, "application/xml") : null;
  if (!opf || !opfPath) throw new Error("That EPUB can't be opened. It may be damaged or copy-protected.");
  const items = new Map([...opf.getElementsByTagNameNS("*", "item")].map((i) => [i.getAttribute("id"), i.getAttribute("href") ?? ""]));
  const chapters = [...opf.getElementsByTagNameNS("*", "itemref")].flatMap((r): Chapter[] => {
    const href = items.get(r.getAttribute("idref"));
    if (!href) return [];
    const doc = xml(decodeURIComponent(new URL(href, `http://x/${opfPath}`).pathname.slice(1)), "text/html");
    if (!doc) return [];
    const title = doc.querySelector("h1,h2,h3")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 80);
    return [{ title: title || undefined, paragraphs: textOf(doc) }];
  });
  const meta = (tag: string) => opf.getElementsByTagNameNS("*", tag)[0]?.textContent?.trim();
  const code = meta("language")?.slice(0, 2).toLowerCase();
  const lang = LANGS.find((l) => l.code.startsWith(code === "or" ? "od" : code || "-"))?.code;
  return textDraft(meta("title") || nameOf(file), chapters, lang, meta("creator"));
}

// ---------- pdf ----------
type Pdf = Awaited<ReturnType<typeof import("pdfjs-dist")["getDocument"]>["promise"]>;
let held: { file: Blob; pdf: Promise<Pdf> } | null = null;

function pdfOf(file: Blob): Promise<Pdf> {
  if (held?.file !== file) {
    held?.pdf.then((p) => p.loadingTask.destroy()).catch(() => {});
    held = {
      file,
      pdf: (async () => {
        const js = await import("pdfjs-dist");
        js.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        return js.getDocument({ data: await file.arrayBuffer(), wasmUrl: "/pdfjs/wasm/", cMapUrl: "/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdfjs/standard_fonts/" }).promise;
      })(),
    };
  }
  return held.pdf;
}

/** A page of a PDF as a picture. Every PDF is read by sight: the letters stored inside Indian-language ones are often wrong. */
export async function pdfPage(file: Blob, index: number, side = 2000): Promise<Blob> {
  const page = await (await pdfOf(file)).getPage(index + 1);
  const one = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: side / Math.max(one.width, one.height) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  // drawn as for print: the usual way waits for the screen to refresh, which never happens in a hidden tab
  await page.render({ canvas, viewport, intent: "print" }).promise;
  const out = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.88));
  page.cleanup();
  if (!out) throw new Error("Couldn't open that page of the PDF.");
  return out;
}

async function pdfDraft(file: File): Promise<Draft> {
  if (file.size > 200 * MB) throw new Error("That PDF is over 200 MB. Split it into parts and add one at a time.");
  let pdf: Pdf;
  try {
    pdf = await pdfOf(file);
  } catch (e) {
    held = null;
    throw new Error((e as Error).name === "PasswordException" ? "That PDF has a password. Remove it and try again." : "That PDF can't be opened. It may be damaged.");
  }
  const info = (await pdf.getMetadata().catch(() => null))?.info as { Title?: string } | undefined;
  const named = info?.Title?.trim();
  return { title: named && !/^(untitled|microsoft word|.*\.\w{2,4}$)/i.test(named) ? named.slice(0, 120) : nameOf(file), lang: null, content: { kind: "pdf", file }, total: pdf.numPages };
}

/** Whatever the listener dropped: one book file, or photos in the order of their names. */
export async function openFiles(files: File[]): Promise<Draft> {
  const photos = files.filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
  if (photos.length && photos.length === files.length) {
    const inOrder = [...photos].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    return { title: "My book", lang: null, content: { kind: "photos", files: inOrder }, total: inOrder.length };
  }
  if (files.length !== 1) throw new Error("Add one book file at a time, or any number of photos.");
  const [f] = files;
  if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) return pdfDraft(f);
  if (f.type === "application/epub+zip" || /\.epub$/i.test(f.name)) return epub(f);
  if (f.type === "text/plain" || /\.txt$/i.test(f.name)) return textDraft(nameOf(f), [{ paragraphs: paragraphsOf(await f.text()) }]);
  throw new Error("Talkies opens PDF, EPUB and text files, and photos of pages.");
}

/** The page at `next`, or null when the book has ended. Chapters still in the free library are fetched as they are reached. */
export async function pageAt(content: Content, next: number): Promise<{ page: Fresh | null; content: Content }> {
  if (content.kind === "photos") return { page: content.files[next] ? { photo: content.files[next] } : null, content };
  if (content.kind === "pdf") return { page: next < (await pdfOf(content.file)).numPages ? { photo: await pdfPage(content.file, next) } : null, content };
  let now = content;
  while (!now.pages[next] && now.more?.titles.length) {
    const { lang, titles: [title, ...left] } = now.more;
    const { paragraphs } = await openText(lang, title);
    now = { ...now, pages: [...now.pages, ...pagesOf([{ title: leaf(title), paragraphs }])], more: { lang, titles: left } };
  }
  return { page: now.pages[next] ?? null, content: now };
}

/** Begin at a chapter or page: what to keep, and the first page to perform. */
export function startAt(d: Draft, at: number): { content: Content; next: number } {
  const c = d.content;
  return c.kind === "text" && c.more ? { content: { ...c, more: { ...c.more, titles: c.more.titles.slice(at) } }, next: 0 } : { content: c, next: at };
}
