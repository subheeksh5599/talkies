"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { hasSpoken, langName, lineNo, lineText, linesOf, MOOD, nameOf, posOf, segAt, tag, totalLines } from "@/lib/book";
import { ask, chatKey, clearChat, replay, useStage } from "@/lib/stage";
import type { Turn } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Loading, PageBody, Rule, Section, Tile, useBook } from "./bits";
import Composer from "./composer";

const NONE: Turn[] = [];
const COLUMN = "mx-auto w-full max-w-3xl";

export default function Ask() {
  const book = useBook();
  const { ready, pos, listen, asking, chats, clip, steps } = useStage();
  const [who, setWho] = useState<string | null>(null);
  const [stop, setStop] = useState<{ book: string; line: number } | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  const total = book ? totalLines(book) : 0;
  const line = book ? (stop?.book === book.id ? Math.min(stop.line, total) : lineNo(book, pos)) : 1;
  const at = book ? posOf(book, line) : pos;
  const able = book?.cast.filter((c) => hasSpoken(book, c.id, at)) ?? [];
  const person = able.find((c) => c.id === who) ?? able[0];
  const turns = (book && person && chats[chatKey(book.id, person.id)]) || NONE;

  const send = async (q: string | Blob) => {
    if (!person || asking) return false;
    setSent(typeof q === "string" ? q : "Listening to your question");
    const ok = await ask(person.id, at, q);
    setSent(null);
    return ok;
  };

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [turns.length, sent]);

  if (!ready) return <Loading />;
  if (!book) return <PageBody><Section><p className="text-muted-foreground">Open a book first, then ask the people in it.</p></Section></PageBody>;

  const spoken = book.cast.flatMap((c) => linesOf(book, c.id).slice(0, 1)).sort((a, b) => lineNo(book, a) - lineNo(book, b));
  const first = spoken[0];
  const heard = lineText(book, book.pages[at.page], at.seg, listen);

  return (
    <PageBody className="flex flex-col">
      <Section aria-label="Who and when">
        <div className={COLUMN}>
          <div role="radiogroup" aria-label="Character" className="flex flex-wrap gap-2">
            {book.cast.map((c) => {
              const can = able.includes(c);
              const on = c === person;
              return (
                <button key={c.id} role="radio" aria-checked={on} disabled={!can || asking} onClick={() => setWho(c.id)}
                  className={cn("flex min-h-11 items-center gap-3 rounded-xl border bg-card py-1.5 pr-4 pl-1.5 text-left transition-colors hover:bg-muted disabled:opacity-60 disabled:hover:bg-card", on && "border-foreground")}>
                  <Tile book={book} who={c.id} />
                  <span><span className="block text-sm font-medium">{c.name}</span>{!can && <span className="block text-xs text-muted-foreground">Hasn&apos;t spoken yet</span>}</span>
                </button>
              );
            })}
            {!book.cast.length && <p className="text-sm text-muted-foreground">Only the narrator speaks in this book so far. Add a page with dialogue.</p>}
          </div>
          {total > 1 && (
            <div className="mt-5">
              <label htmlFor="stop" className="flex items-baseline justify-between gap-4 text-sm">
                <span className="font-medium">The story stops at line {line}</span>
                <span className="num text-xs text-muted-foreground">of {total}</span>
              </label>
              <input id="stop" type="range" min={1} max={total} value={line} disabled={asking} className="stop-range mt-1 w-full" style={{ "--at": `${((line - 1) / (total - 1)) * 100}%` } as React.CSSProperties}
                onChange={(e) => setStop({ book: book.id, line: Number(e.target.value) })} />
              <p className="mt-1 truncate font-script text-sm text-muted-foreground" lang={tag(listen)}>{heard}</p>
            </div>
          )}
        </div>
      </Section>
      <Rule />

      <div className={cn("flex flex-1 flex-col gap-6 px-4 py-6", COLUMN)}>
        {!person && first && (
          <div className="my-auto max-w-lg py-6">
            <h2 className="title text-3xl">Nobody has spoken yet</h2>
            <p className="mt-3 text-muted-foreground">A character can answer once they have said something. The first to speak is {nameOf(book, segAt(book, first)!.speaker)}, at line {lineNo(book, first)}.</p>
            <Button size="lg" className="mt-5" onClick={() => setStop({ book: book.id, line: lineNo(book, first) })}>Stop at line {lineNo(book, first)}</Button>
          </div>
        )}
        {person && !turns.length && !sent && (
          <div className="my-auto max-w-lg py-6">
            <h2 className="title text-3xl">{person.name} knows the first {line} {line === 1 ? "line" : "lines"}, nothing after</h2>
            <p className="mt-3 text-muted-foreground">Ask in any of the 11 languages. The answer comes back in the same one, spoken in {person.name}&apos;s own voice. Move the slider and ask again to hear what changes.</p>
          </div>
        )}
        {turns.length > 0 && person && (
          <div className="flex justify-end">
            <Button variant="ghost" onClick={() => {
              const undo = clearChat(person.id);
              toast.add({ title: "Conversation cleared", actionProps: { children: "Undo", onClick: undo } });
            }}>Clear conversation</Button>
          </div>
        )}
        {person && turns.map((t, i) => (
          <article key={i} className="flex flex-col gap-3">
            <p lang={tag(t.lang)} className="ml-auto max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 leading-relaxed">{t.q}</p>
            <div className="flex items-start gap-3">
              <Tile book={book} who={person.id} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">{person.name}</span>, {MOOD[t.emotion]}, in {langName(t.lang)}, at line {t.line}</p>
                <p lang={tag(t.lang)} className={cn("mt-1 font-script text-lg leading-relaxed", clip?.key === t.a && "-ml-2 w-fit rounded-md bg-live px-2")}>{t.a}</p>
                <Button variant="ghost" className="-ml-3.5 mt-1" onClick={() => replay(person.id, t)}><Volume2 />Hear it again</Button>
              </div>
            </div>
          </article>
        ))}
        {sent && (
          <div className="flex flex-col gap-3" role="status">
            <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-4 py-2.5">{sent}</p>
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />{person && nameOf(book, person.id)} is answering</p>
          </div>
        )}
        {/* the margin keeps the last answer clear of the question box, which floats over the bottom */}
        <div ref={end} className="scroll-mb-28" />
      </div>

      <div className={cn("sticky bottom-0 bg-background px-4 pb-4", COLUMN)}>
        <Composer label="Your question" verb="Ask" placeholder={person ? `Ask ${person.name}` : "Nobody has spoken yet"} disabled={!person || asking || !!steps} onSend={send} />
      </div>
    </PageBody>
  );
}
