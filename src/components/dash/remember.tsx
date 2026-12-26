"use client";

import { useState, useSyncExternalStore } from "react";
import { LoaderCircle, Play, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasSpoken, lineNo, lineText, nameOf, posOf, tag, totalLines } from "@/lib/book";
import { ENOUGH, heardEnough, inReach, nextStop, placeOf, split, wait, type Card, type Mark } from "@/lib/recall";
import { answerCard, goTo, hearCard, hearLine, nextCard, playAt, replay, unlock, useStage, writeCards } from "@/lib/stage";
import type { Book } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Loading, PageBody, Rule, Section, Tile, useBook } from "./bits";
import Composer from "./composer";

const NONE: Card[] = [];
const COLUMN = "mx-auto w-full max-w-3xl";
const SAID: Record<Mark, string> = { right: "You remembered", partly: "Partly right", missed: "Not what happened" };
const LAST: Record<Mark, string> = { right: "Remembered", partly: "Partly remembered", missed: "Missed" };

let clock = 0;
const tick = (changed: () => void) => {
  clock = Date.now();
  const t = setInterval(() => { clock = Date.now(); changed(); }, 5000);
  return () => clearInterval(t);
};
/** The time, refreshed often enough that a question turns up when it is due. */
const useNow = () => useSyncExternalStore(tick, () => clock, () => 0);

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What to do when there is no question to answer: always one clear next step. */
function Start({ title, children, action }: { title: string; children: React.ReactNode; action: React.ReactNode }) {
  return (
    <Section>
      <div className={cn("py-6", COLUMN)}>
        <h2 className="title max-w-xl text-3xl sm:text-4xl">{title}</h2>
        <p className="mt-3 max-w-lg text-muted-foreground">{children}</p>
        <div className="mt-6 flex flex-wrap gap-2">{action}</div>
      </div>
    </Section>
  );
}

function Ask({ book, card, more }: { book: Book; card: Card; more: number }) {
  const { verdict, hint, quizzing, listen, steps } = useStage();
  const [sent, setSent] = useState<string | null>(null);
  const done = verdict?.card === card.id ? verdict : null;
  const again = hint?.card === card.id ? hint : null;
  const at = placeOf(book, card.source)!;
  const send = async (said: string | Blob) => {
    setSent(typeof said === "string" ? said : "Listening to your answer");
    const ok = await answerCard(card, said);
    setSent(null);
    return ok;
  };
  return (
    <>
      <Section aria-label="Question">
        <div className={COLUMN}>
          <div className="flex items-center gap-3">
            <Tile book={book} who={card.asker} />
            <p className="min-w-0 flex-1 text-sm font-medium">{nameOf(book, card.asker)} asks</p>
            {more > 0 && <p className="num text-sm text-muted-foreground">{more} more after this</p>}
          </div>
          <h2 lang={tag(card.lang)} className="mt-4 font-script text-2xl leading-relaxed font-medium text-heading">{card.question}</h2>
          <Button variant="ghost" className="mt-2 -ml-3.5" disabled={!!quizzing} onClick={() => hearCard(card)}><Volume2 />Hear the question</Button>
        </div>
      </Section>
      <Rule />
      <Section aria-label="Your answer">
        <div className={cn("flex flex-col gap-6", COLUMN)}>
          {(sent ?? done?.said ?? again?.said) && <p lang={done ? tag(done.lang) : undefined} className="ml-auto max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 leading-relaxed">{sent ?? done?.said ?? again?.said}</p>}
          <div role="status" className="empty:hidden">
            {quizzing === "marking" && <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />{nameOf(book, card.asker)} is thinking about it</p>}
            {again && !quizzing && (
              <div className="rounded-xl bg-muted p-4">
                <p className="text-sm font-medium">Not quite. This comes just before it</p>
                <p lang={tag(listen)} className="mt-1 font-script leading-relaxed">{lineText(book, book.pages[again.at.page], again.at.seg, listen)}</p>
                <Button variant="outline" className="mt-3" onClick={() => hearLine(again.at)}><Play />Hear line {lineNo(book, again.at)}</Button>
              </div>
            )}
            {done && (
              <div className="flex items-start gap-3">
                <Tile book={book} who={card.asker} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{done.mark === "right" && done.hinted ? "You remembered, with a hint" : SAID[done.mark]}</p>
                  <p lang={tag(done.lang)} className="mt-1 font-script text-lg leading-relaxed">{done.a}</p>
                  <Button variant="ghost" className="mt-1 -ml-3.5" onClick={() => replay(card.asker, done)}><Volume2 />Hear it again</Button>
                  <div className="mt-3 rounded-xl bg-muted p-4">
                    <p lang={tag(listen)} className="font-script leading-relaxed">{lineText(book, book.pages[at.page], at.seg, listen)}</p>
                    <Button variant="outline" className="mt-3" onClick={() => hearLine(at)}><Play />Hear line {lineNo(book, at)}</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
          {done
            ? <Button size="lg" className="self-start sm:ml-11" onClick={nextCard}>{more ? "Next question" : "Done"}</Button>
            : <Composer key={card.id} label="Your answer" verb="Answer" placeholder={again ? "Try once more" : "Answer in any language"} disabled={!!quizzing || !!steps} onSend={send} />}
        </div>
      </Section>
    </>
  );
}

export default function Remember() {
  const book = useBook();
  const { ready, pos, cards, verdict, quizzing, steps, playing } = useStage();
  const now = useNow();
  if (!ready) return <Loading />;
  if (!book) return <PageBody><Section><p className="text-muted-foreground">Open a book first, then see what you remember of it.</p></Section></PageBody>;

  const all = cards[book.id] ?? NONE;
  const seen = inReach(book, all, pos);
  const { due, later } = split(seen, now);
  const shown = seen.find((c) => c.id === verdict?.card) ?? due[0];
  const asked = later.filter((c) => c.last && c.id !== shown?.id);
  const line = lineNo(book, pos);
  const ahead = nextStop(book, all, pos);
  const askers = [...book.cast.filter((c) => hasSpoken(book, c.id, pos)).map((c) => c.name), "the narrator"];
  const busy = !!quizzing || !!steps;
  const write = (label: string, quiet = false) => (
    <Button size="lg" variant={quiet ? "outline" : "default"} disabled={busy} onClick={writeCards}>
      {quizzing === "writing" && <LoaderCircle className="animate-spin" />}{quizzing === "writing" ? "Thinking of questions" : label}
    </Button>
  );

  return (
    <PageBody>
      {shown ? (
        <Ask key={shown.id} book={book} card={shown} more={due.filter((c) => c.id !== shown.id).length} />
      ) : !heardEnough(book, pos) ? (
        <Start title={`Listen to the first ${Math.min(ENOUGH, totalLines(book))} lines`} action={
          playing ? null : <Button size="lg" disabled={busy} onClick={() => { unlock(); playAt(pos); }}><Play className="fill-current" />Play from line {line}</Button>
        }>Then the people in the book will ask you about them. You are at line {line}.</Start>
      ) : !seen.length && ahead ? (
        <Start title={`Your questions start at line ${ahead}`} action={<><Button size="lg" disabled={busy} onClick={() => goTo(posOf(book, ahead))}>Go to line {ahead}</Button>{write(`Ask me about lines 1 to ${line}`, true)}</>}>
          You are at line {line}, so they stay hidden until you get there.
        </Start>
      ) : asked.length ? (
        <Start title="Nothing to answer now" action={write("Ask me something new")}>The next question comes back {wait(asked[0].due, now)}.</Start>
      ) : (
        <Start title={`${list(askers).replace(/^t/, "T")} ${askers.length > 1 ? "have" : "has"} questions for you`} action={write("Ask me")}>
          They know only the {line} lines you have heard, and they ask again before you forget.
        </Start>
      )}

      <Rule />

      {asked.length > 0 && (
        <Section>
          <div className={COLUMN}>
            <h2 className="text-base font-medium">Coming back</h2>
            <ul className="mt-2 divide-y">
              {asked.map((c) => (
                <li key={c.id} className="flex items-start gap-3 py-3">
                  <Tile book={book} who={c.asker} />
                  <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:justify-between sm:gap-6">
                    <p lang={tag(c.lang)} className="font-script leading-relaxed">{c.question}</p>
                    <p className="num shrink-0 text-sm text-muted-foreground sm:text-right"><span className={c.last === "right" ? "text-foreground" : ""}>{LAST[c.last!]}</span>, back {wait(c.due, now)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}
    </PageBody>
  );
}
