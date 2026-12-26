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
import { inkOf, Loading, PageBody, useBook } from "./bits";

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
        <h2 className="text-xl font-medium">No book open</h2>
        <p className="mt-2 max-w-md text-muted-foreground">Add a photo of a printed page. Talkies reads it, casts everyone in it and performs it.</p>
      </PageBody>
    );
  }

  const first = firstSpoken(book);
  const recappable = canRecap(heardText(book, pos));
  const early = !!first && lineNo(book, pos) < lineNo(book, first);

  return (
    <PageBody className={photo && src ? "max-w-7xl" : "max-w-4xl"}>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="font-script text-2xl font-semibold" lang={tag(book.lang)}>{book.title}</h2>
          {book.source && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{book.source}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {newHere && early && <Button size="lg" className="px-4" disabled={!!steps} onClick={() => { unlock(); playAt(first); }}><Play className="fill-current" />Hear a scene</Button>}
          <Button variant="outline" size="lg" onClick={playRecap} disabled={!!steps || !recappable} aria-describedby={recappable ? undefined : "no-recap"}><RotateCcw />Previously on</Button>
          {src && <Button variant="outline" size="lg" onClick={() => setPhoto(!photo)} aria-pressed={photo}><ImageIcon />{photo ? "Hide the photo" : "Show the photo"}</Button>}
          {!recappable && <p id="no-recap" className="w-full text-sm text-muted-foreground">Listen a little further for a recap</p>}
        </div>
      </div>

      {recap && (
        <div className="mt-6 flex items-start gap-4 rounded-xl bg-live p-5">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-medium">Previously on {book.title}</h3>
            <p className="mt-2 font-script text-lg leading-relaxed" lang={tag(listen)}>{recap}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={closeRecap} aria-label="Close the recap"><X /></Button>
        </div>
      )}

      {book.pages.length > 1 && (
        <nav aria-label="Pages" className="mt-6 flex flex-wrap gap-1">
          {book.pages.map((p, i) => (
            <Button key={p.id} variant={i === pos.page ? "secondary" : "ghost"} aria-current={i === pos.page ? "page" : undefined} onClick={() => { unlock(); playAt({ page: i, seg: 0 }); }}>Page {i + 1}</Button>
          ))}
        </nav>
      )}

      <div className={cn("mt-6 grid grid-cols-1 gap-6", photo && src && "xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]")}>
        <div ref={script} className="rounded-xl bg-card py-3 ring-1 ring-border">
          {page.segments.map((s, i) => {
            const on = pos.seg === i;
            const enters = i === 0 || page.segments[i - 1].speaker !== s.speaker;
            const narr = s.speaker === NARRATOR;
            return (
              <div key={i} data-line={`${pos.page}-${i}`} className={cn("group/line relative scroll-my-10", on && !clip && "bg-live")}>
                <button
                  className="grid w-full grid-cols-[2rem_minmax(0,1fr)] gap-x-3 px-3 py-2.5 text-left -outline-offset-2 transition-colors hover:bg-foreground/4 sm:grid-cols-[2rem_7.5rem_minmax(0,1fr)] sm:px-5"
                  aria-current={on ? "true" : undefined}
                  onClick={() => { unlock(); playAt({ page: pos.page, seg: i }); }}
                >
                  <span className="num pt-1.5 text-xs text-muted-foreground">{i + 1}</span>
                  <span className="col-start-2 flex items-baseline gap-2 sm:col-start-auto sm:block sm:pt-1">
                    <span className={cn("block truncate text-sm font-medium", !enters && "sm:sr-only")} style={{ color: inkOf(book, s.speaker) }}>{nameOf(book, s.speaker)}</span>
                    <span className="block text-xs text-muted-foreground">{MOOD[s.emotion]}</span>
                  </span>
                  <span lang={tag(listen)} className={cn("col-start-2 font-script text-lg leading-loose sm:col-start-auto", narr && "text-foreground/80")}>{lineText(book, page, i, listen)}</span>
                </button>
                {on && first && (
                  <Link href="/dashboard/ask" onClick={() => (early ? goTo(first) : pause())} className="mx-3 mb-3 ml-14 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 sm:ml-[12.25rem]"><MessageCircle className="size-4" />{early ? `Ask ${nameOf(book, segAt(book, first)!.speaker)}, who first speaks at line ${lineNo(book, first)}` : "Stop here and ask someone"}</Link>
                )}
              </div>
            );
          })}
        </div>
        {photo && src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`Printed page ${pos.page + 1}`} className="w-full rounded-xl ring-1 ring-border xl:sticky xl:top-6 xl:max-h-[calc(100svh-14rem)] xl:object-contain xl:object-top" />
        )}
      </div>
    </PageBody>
  );
}
