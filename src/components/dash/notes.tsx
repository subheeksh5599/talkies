"use client";

import { useState } from "react";
import { Copy, LoaderCircle, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { lineNo, lineText, nameOf, pageNo, segAt, tag } from "@/lib/book";
import { asText, inOrder, type Note } from "@/lib/notes";
import { placeOf } from "@/lib/recall";
import { playAt, removeNote, takeNote, unlock, useStage } from "@/lib/stage";
import { Loading, PageBody, Rule, Section, Tile, useBook } from "./bits";
import Composer from "./composer";

const NONE: Note[] = [];
const COLUMN = "mx-auto w-full max-w-3xl";

export default function Notes() {
  const book = useBook();
  const { ready, pos, listen, notes, noting, steps } = useStage();
  const [exact, setExact] = useState<string | null>(null);
  if (!ready) return <Loading />;
  if (!book) return <PageBody><Section><p className="text-muted-foreground">Open a book first, then keep your thoughts about it here.</p></Section></PageBody>;

  const mine = inOrder(book, notes[book.id] ?? NONE);
  const here = segAt(book, pos)!;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText(book, mine, listen));
      toast.add({ title: "Notes copied" });
    } catch {
      toast.add({ title: "The browser didn't allow copying" });
    }
  };

  return (
    <PageBody>
      <Section aria-labelledby="new-note">
        <div className={COLUMN}>
          <h2 id="new-note" className="title text-3xl">What are you thinking?</h2>
          <p className="mt-3 max-w-lg text-muted-foreground">Say it as it comes. The ums and false starts are left out, and it stays with the line you stopped at.</p>
          <div className="mt-5 flex items-start gap-3 rounded-xl bg-muted p-4">
            <Tile book={book} who={here.speaker} />
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">{nameOf(book, here.speaker)}, page {pageNo(book, pos.page)}, line {pos.seg + 1}</p>
              <p lang={tag(listen)} className="mt-1 line-clamp-3 font-script leading-relaxed">{lineText(book, book.pages[pos.page], pos.seg, listen)}</p>
            </div>
          </div>
          <div className="mt-4"><Composer label="Your note" verb="Save" placeholder="Say or type a thought, in any language" disabled={noting || !!steps} onSend={takeNote} /></div>
          <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted-foreground empty:hidden">{noting && <><LoaderCircle className="size-4 animate-spin" />Writing it down</>}</p>
        </div>
      </Section>
      <Rule />
      {mine.length > 0 && (
        <Section aria-labelledby="my-notes">
          <div className={COLUMN}>
            <div className="flex items-center justify-between gap-4">
              <h2 id="my-notes" className="text-base font-medium">{mine.length} {mine.length === 1 ? "note" : "notes"} on this book</h2>
              <Button variant="outline" onClick={copy}><Copy />Copy all</Button>
            </div>
            <ul className="mt-2 divide-y">
              {mine.map((n) => {
                const at = placeOf(book, n.at);
                const seg = at && segAt(book, at);
                return (
                  <li key={n.id} className="py-5">
                    {seg && <p lang={tag(listen)} className="line-clamp-2 border-l-2 pl-3 font-script text-sm leading-relaxed text-muted-foreground">{lineText(book, book.pages[at.page], at.seg, listen)}</p>}
                    <p className="mt-2 font-script text-lg leading-relaxed whitespace-pre-wrap">{n.text}</p>
                    {exact === n.id && n.heard && <p className="mt-1 text-sm text-muted-foreground">You said: {n.heard}</p>}
                    <div className="mt-2 -ml-3.5 flex flex-wrap items-center gap-1">
                      {at && <Button variant="ghost" disabled={!!steps} aria-label={`Play from line ${lineNo(book, at)}`} onClick={() => { unlock(); playAt(at); }}><Play />Page {pageNo(book, at.page)}, line {at.seg + 1}</Button>}
                      {n.heard && n.heard !== n.text && <Button variant="ghost" aria-expanded={exact === n.id} onClick={() => setExact(exact === n.id ? null : n.id)}>{exact === n.id ? "Hide what I said" : "What I said"}</Button>}
                      <Button variant="ghost" size="icon" className="ml-auto" aria-label="Delete this note" onClick={() => toast.add({ title: "Note deleted", actionProps: { children: "Undo", onClick: removeNote(book.id, n.id) } })}><Trash2 /></Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </Section>
      )}
    </PageBody>
  );
}
