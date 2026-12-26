"use client";

import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, MessageCircle, Play, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { canRecap, firstSpoken, heardText, lineNo, lineText, MOOD, nameOf, NARRATOR, segAt, tag } from "@/lib/book";
import { loadPhoto } from "@/lib/photos";
import { closeRecap, goTo, pause, playAt, playRecap, unlock, useStage } from "@/lib/stage";
import { cn } from "@/lib/utils";
import type { Page } from "@/lib/types";
import { inkOf, Loading, PageBody, Rule, Section, useBook } from "./bits";

function usePhoto(page?: Page) {
  const [got, setGot] = useState<{ id: string; url: string } | null>(null);
  const id = page?.id;
  const fixed = page?.image;
  useEffect(() => {
    if (!id || fixed) return;
    let url = "";
    let live = true;
    loadPhoto(id).then((b) => {
      if (!b || !live) return;
      url = URL.createObjectURL(b);
      setGot({ id, url });
    });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [id, fixed]);
  return fixed ?? (got?.id === id ? got?.url : undefined);
}

export default function Perform() {
  const book = useBook();
  const { ready, pos, listen, recap, steps, clip, newHere } = useStage();
  const [photo, setPhoto] = useState(false);
  const script = useRef<HTMLDivElement>(null);
  const page = book?.pages[pos.page];
  const src = usePhoto(page);

  // keep the spoken line in view
  useEffect(() => {
    script.current?.querySelector(`[data-line="${pos.page}-${pos.seg}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [pos, listen]);

  if (!ready) return <Loading />;
  if (!book || !page) {
    return (
      <PageBody>
        <Section>
          <h2 className="title text-3xl">No book open</h2>
          <p className="mt-3 max-w-md text-muted-foreground">Add a photo of a printed page. Talkies reads it, casts everyone in it and performs it.</p>
        </Section>
      </PageBody>
    );
  }

  const first = firstSpoken(book);
  const recappable = canRecap(heardText(book, pos));
  const early = !!first && lineNo(book, pos) < lineNo(book, first);

  return (
    <PageBody className="flex flex-col">
      <Section className="flex flex-wrap items-start gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="font-script text-3xl font-semibold text-heading" lang={tag(book.lang)}>{book.title}</h2>
          {book.source && <p className="mt-2 max-w-prose text-sm text-muted-foreground">{book.source}</p>}
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            {newHere && early && <Button disabled={!!steps} onClick={() => { unlock(); playAt(first); }}><Play className="fill-current" />Hear a scene</Button>}
            <Button variant="outline" onClick={playRecap} disabled={!!steps || !recappable} aria-describedby={recappable ? undefined : "no-recap"}><RotateCcw />Previously on</Button>
            {src && <Button variant="outline" onClick={() => setPhoto(!photo)} aria-pressed={photo}><ImageIcon />{photo ? "Hide the photo" : "Show the photo"}</Button>}
          </div>
          {!recappable && <p id="no-recap" className="mt-2 text-sm text-muted-foreground sm:text-right">Listen a little further for a recap</p>}
        </div>
      </Section>
      <Rule />

      {recap && (
        <>
          <Section className="flex items-start gap-4 bg-live">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-medium">Previously on {book.title}</h3>
              <p className="mt-2 max-w-3xl font-script text-lg leading-relaxed" lang={tag(listen)}>{recap}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={closeRecap} aria-label="Close the recap"><X /></Button>
          </Section>
          <Rule />
        </>
      )}

      {book.pages.length > 1 && (
        <>
          <nav aria-label="Pages" className="flex flex-wrap gap-1 px-4 py-2 md:px-6 lg:px-8">
            {book.pages.map((p, i) => (
              <Button key={p.id} variant={i === pos.page ? "secondary" : "ghost"} aria-current={i === pos.page ? "page" : undefined} onClick={() => { unlock(); playAt({ page: i, seg: 0 }); }}>Page {i + 1}</Button>
            ))}
          </nav>
          <Rule />
        </>
      )}

      <div className={cn("grid flex-1 grid-cols-1", photo && src && "xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]")}>
        {/* the script's columns are drawn once, so the lines run unbroken past the last row */}
        <div ref={script} className="sm:bg-[linear-gradient(var(--border),var(--border)),linear-gradient(var(--border),var(--border))] sm:bg-[length:1px_100%] sm:bg-[position:4rem_0,13rem_0] sm:bg-no-repeat">
          {page.segments.map((s, i) => {
            const on = pos.seg === i;
            const enters = i === 0 || page.segments[i - 1].speaker !== s.speaker;
            const narr = s.speaker === NARRATOR;
            const live = on && !clip;
            return (
              <div key={i} data-line={`${pos.page}-${i}`} className={cn("relative scroll-my-10", live && "bg-live before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-signal")}>
                <button
                  className="grid w-full grid-cols-[2rem_minmax(0,1fr)] gap-x-2 px-4 py-2.5 text-left -outline-offset-2 transition-colors hover:bg-foreground/4 sm:grid-cols-[4rem_9rem_minmax(0,1fr)] sm:gap-x-0 sm:p-0"
                  aria-current={on ? "true" : undefined}
                  onClick={() => { unlock(); playAt({ page: pos.page, seg: i }); }}
                >
                  <span className="num pt-1.5 text-xs text-muted-foreground sm:pt-4 sm:pr-4 sm:text-right">{i + 1}</span>
                  <span className="col-start-2 flex items-baseline gap-2 sm:col-start-auto sm:block sm:px-4 sm:pt-3.5">
                    <span className={cn("block truncate text-sm font-medium", !enters && "sm:sr-only")} style={{ color: inkOf(book, s.speaker) }}>{nameOf(book, s.speaker)}</span>
                    <span className="block text-xs text-muted-foreground">{MOOD[s.emotion]}</span>
                  </span>
                  <span lang={tag(listen)} className={cn("col-start-2 max-w-3xl font-script text-lg leading-loose sm:col-start-auto sm:px-6 sm:py-2.5", narr && "text-foreground/80")}>{lineText(book, page, i, listen)}</span>
                </button>
                {on && first && (
                  <Link href="/dashboard/ask" onClick={() => (early ? goTo(first) : pause())} className="mr-4 mb-3 ml-14 inline-flex items-center gap-2 text-sm font-medium text-link underline-offset-4 hover:underline max-md:min-h-11 sm:ml-[14.5rem]"><MessageCircle className="size-4 shrink-0" />{early ? `Ask ${nameOf(book, segAt(book, first)!.speaker)}, who first speaks at line ${lineNo(book, first)}` : "Stop here and ask someone"}</Link>
                )}
              </div>
            );
          })}
        </div>
        {photo && src && (
          <div className="border-t p-4 xl:border-t-0 xl:border-l">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Printed page ${pos.page + 1}`} className="w-full rounded-lg ring-1 ring-border xl:sticky xl:top-4 xl:max-h-[calc(100svh-12rem)] xl:object-contain xl:object-top" />
          </div>
        )}
      </div>
    </PageBody>
  );
}
