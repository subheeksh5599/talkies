"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { BookUp, Camera, LoaderCircle, Play, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { clampPos, langName, pageNo, pageTotal, progress, tag } from "@/lib/book";
import { fromLibrary, openFiles, pasted, type Draft } from "@/lib/content";
import { leaf, parent, searchBooks, type Found } from "@/lib/find";
import { offer, openBook, playAt, removeBook, renameBook, SAMPLE, unlock, useStage } from "@/lib/stage";
import { STARTERS } from "@/lib/starters";
import { loadPlaces } from "@/lib/store";
import { LANGS, type Book, type Lang } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Loading, Mark, PageBody, Rule, Section } from "./bits";

const FILES = ".pdf,.epub,.txt,application/pdf,application/epub+zip,text/plain,image/*";
const GRID = "mt-6 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6";
const key = (f: Found) => `${f.lang}:${f.title}`;

/** A cover drawn from the title, so every book has one. The same title always gets the same colour. */
function Cover({ title, by, lang }: { title: string; by?: string; lang: Lang }) {
  const n = [...title].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7);
  return (
    <span className="flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-md p-4 pl-5 text-left text-primary-foreground shadow-raise" style={{ background: `linear-gradient(to right, rgb(0 0 0 / 22%), transparent 7%), var(--role-${(n % 8) + 1})` }}>
      <span>
        <span lang={tag(lang)} className="line-clamp-4 font-script text-xl leading-snug font-semibold [overflow-wrap:anywhere]">{title}</span>
        {by && <span className="mt-1 block text-sm">{by}</span>}
      </span>
      <span className="flex items-end justify-between text-xs"><span>{langName(lang)}</span><Mark className="size-6" /></span>
    </span>
  );
}

function Owned({ book, onOpen }: { book: Book; onOpen: () => void }) {
  const { bookId, pos, steps } = useStage();
  const [draft, setDraft] = useState<string | null>(null);
  const at = book.id === bookId ? pos : clampPos(book, loadPlaces()[book.id]?.pos);
  const sample = book.id === SAMPLE;
  const total = pageTotal(book);
  const done = progress(book, at);
  return (
    <li className="min-w-0">
      <button className="block w-full rounded-md transition-transform hover:-translate-y-0.5 disabled:opacity-60" disabled={!!steps} onClick={onOpen} aria-label={`Open ${book.title}`}>
        <Cover title={book.title} lang={book.lang} />
      </button>
      {draft === null ? (
        <>
          {done !== null && <span className="mt-3 block h-1 overflow-hidden rounded-full bg-border" aria-hidden="true"><span className="block h-full bg-signal" style={{ width: `${done * 100}%` }} /></span>}
          <p className="mt-2 text-sm text-muted-foreground">Page {pageNo(book, at.page)}{total ? ` of ${total}` : ""}</p>
          <div className="-ml-2.5 flex flex-wrap">
            <Button variant="ghost" size="sm" className="max-md:h-11" onClick={() => setDraft(book.title)} aria-label={`Rename ${book.title}`}>Rename</Button>
            {(!sample || book.touched) && (
              <Button variant="ghost" size="sm" className="max-md:h-11" disabled={!!steps} aria-label={sample ? "Reset the sample" : `Remove ${book.title}`} onClick={() => {
                const undo = removeBook(book.id);
                toast.add({ title: sample ? "Sample book put back as it was" : `Removed ${book.title}`, actionProps: { children: "Undo", onClick: undo } });
              }}>{sample ? "Reset" : "Remove"}</Button>
            )}
          </div>
        </>
      ) : (
        <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); renameBook(book.id, draft); setDraft(null); }}>
          <Input autoFocus aria-label="Book title" maxLength={120} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} />
          <Button type="submit" size="sm" className="max-md:h-11" disabled={!draft.trim()}>Save</Button>
        </form>
      )}
    </li>
  );
}

export default function Shelf() {
  const { ready, books, bookId, steps, pos, newHere } = useStage();
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("hi-IN");
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; hits: Found[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null); // what is being opened or searched
  const [problem, setProblem] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  if (!ready) return <Loading />;

  const work = async (what: string, job: () => Promise<void>) => {
    setBusy(what);
    setProblem(null);
    try {
      await job();
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const open = (what: string, make: () => Promise<Draft>) => {
    unlock();
    return work(what, async () => offer(await make()));
  };
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = [...(e.target.files ?? [])];
    e.target.value = "";
    if (list.length) open("files", () => openFiles(list));
  };
  const off = !!busy || !!steps;
  const current = newHere ? undefined : books.find((b) => b.id === bookId);
  const mine = books.some((b) => b.id !== SAMPLE);

  return (
    <PageBody>
      {current && (
        <>
          <Section aria-labelledby="continue" className="flex flex-wrap items-center justify-between gap-4 bg-live">
            <div className="min-w-0">
              <h2 id="continue" className="text-sm font-medium">Carry on where you stopped</h2>
              <p className="mt-1 font-script text-xl font-semibold text-heading" lang={tag(current.lang)}>{current.title}</p>
              <p className="text-sm text-muted-foreground">Page {pageNo(current, pos.page)}{pageTotal(current) ? ` of ${pageTotal(current)}` : ""}, line {pos.seg + 1}</p>
            </div>
            <Button disabled={off} onClick={() => { unlock(); playAt(pos); router.push("/dashboard"); }}><Play className="fill-current" />Continue</Button>
          </Section>
          <Rule />
        </>
      )}
      <div className="grid lg:grid-cols-2 lg:divide-x">
        <Section aria-labelledby="own">
          <h2 id="own" className="title text-3xl">Add your own book</h2>
          <p className="mt-3 max-w-md text-muted-foreground">A whole PDF or EPUB, a text file, or photos of the pages. You can also drop them anywhere on this screen.</p>
          <input ref={files} type="file" hidden multiple accept={FILES} onChange={pick} />
          <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={pick} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Button disabled={off} onClick={() => { unlock(); files.current?.click(); }}>{busy === "files" ? <LoaderCircle className="animate-spin" /> : <BookUp />}Choose a book</Button>
            <Button variant="outline" className="md:hidden" disabled={off} onClick={() => { unlock(); camera.current?.click(); }}><Camera />Photograph a page</Button>
            <Button variant="outline" aria-expanded={text !== null} onClick={() => setText(text === null ? "" : null)}>Paste text</Button>
          </div>
          {text !== null && (
            <form className="mt-4 grid gap-2" onSubmit={(e) => { e.preventDefault(); open("text", async () => pasted(text)); }}>
              <textarea autoFocus aria-label="Text to perform" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a story, a chapter or an article" className="w-full rounded-lg border border-input bg-card p-3 text-base outline-none focus-visible:border-ring" />
              <Button type="submit" className="justify-self-start" disabled={off || !text.trim()}>Continue</Button>
            </form>
          )}
        </Section>

        <Section aria-labelledby="free" className="max-lg:border-t">
          <h2 id="free" className="title text-3xl">Or find a free one</h2>
          <p className="mt-3 max-w-md text-muted-foreground">Search the free library at Wikisource by title or author, typed in the language of the book.</p>
          <form className="mt-5 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const q = query.trim(); if (q) work("search", async () => setFound({ query: q, hits: await searchBooks(lang, q) })); }}>
            <NativeSelect aria-label="Language to search in" value={lang} onChange={(e) => { setLang(e.target.value as Lang); setFound(null); }}>
              {LANGS.map((l) => <NativeSelectOption key={l.code} value={l.code}>{l.name}</NativeSelectOption>)}
            </NativeSelect>
            <Input className="min-w-40 flex-1 basis-0" type="search" aria-label="Title or author" placeholder="Title or author" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Button type="submit" disabled={off || !query.trim()}>{busy === "search" ? <LoaderCircle className="animate-spin" /> : <Search />}Search</Button>
          </form>
          <div aria-live="polite">
            {found && (found.hits.length ? (
              <ul className="mt-4 max-h-80 divide-y overflow-y-auto rounded-lg border">
                {found.hits.map((f) => (
                  <li key={key(f)}>
                    <button className="flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left -outline-offset-2 hover:bg-muted disabled:opacity-60" disabled={off} onClick={() => open(key(f), () => fromLibrary(f))}>
                      <span className="min-w-0 flex-1">
                        <span lang={tag(f.lang)} className="block font-script font-medium">{leaf(f.title)}</span>
                        {parent(f.title) && <span className="block truncate text-sm text-muted-foreground">from {parent(f.title)}</span>}
                      </span>
                      {busy === key(f) && <LoaderCircle className="size-4 animate-spin" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 text-muted-foreground">Nothing found for “{found.query}” in {langName(lang)}. Try the author’s name, or fewer words.</p>)}
          </div>
        </Section>
      </div>
      {problem && <p role="alert" className="border-t bg-muted px-4 py-3 text-destructive md:px-6 lg:px-8">{problem}</p>}
      <Rule />

      {/* the listener's own books come first as soon as there is one */}
      <div className={cn("flex flex-col", !mine && "flex-col-reverse")}>
        <Section aria-labelledby="yours">
          <h2 id="yours" className="title text-2xl">Your books</h2>
          <ul className={GRID}>
            {books.map((b) => <Owned key={b.id} book={b} onOpen={() => { unlock(); if (b.id !== bookId) openBook(b.id); router.push("/dashboard"); }} />)}
          </ul>
        </Section>
        <Rule />
        <Section aria-labelledby="begin">
          <h2 id="begin" className="title text-2xl">Start with a classic</h2>
          <p className="mt-2 text-muted-foreground">Free to read, and performed live when you open one.</p>
          <ul className={GRID}>
            {STARTERS.map((s) => (
              <li key={key(s)}>
                <button className="relative block w-full rounded-md transition-transform hover:-translate-y-0.5 disabled:opacity-60" disabled={off} onClick={() => open(key(s), () => fromLibrary(s))} aria-label={`Open ${s.name} by ${s.by}`}>
                  <Cover title={s.name} by={s.by} lang={s.lang} />
                  {busy === key(s) && <LoaderCircle className="absolute top-1/2 left-1/2 -mt-4 -ml-4 size-8 animate-spin text-primary-foreground" />}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </PageBody>
  );
}
