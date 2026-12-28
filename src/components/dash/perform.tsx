"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon, ImagePlus, LoaderCircle, MessageCircle, NotebookPen, Play, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { canRecap, firstSpoken, heardText, lineNo, lineText, MOOD, nameOf, NARRATOR, pageNo, pageTotal, segAt, tag } from "@/lib/book";
import { loadPhoto } from "@/lib/photos";
import { closeRecap, goTo, jumpTo, nextPage, pause, playAt, playRecap, removePage, unlock, useStage } from "@/lib/stage";
import { cn } from "@/lib/utils";
import type { Page } from "@/lib/types";
import AddPage from "./add-page";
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

/** Skip to a later page of a whole book. */
function GoTo({ from, total, disabled }: { from: number; total: number; disabled: boolean }) {
  const [no, setNo] = useState("");
  return (
    <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); jumpTo(Number(no)); setNo(""); }}>
      <Input type="number" inputMode="numeric" className="w-28" aria-label={`Skip ahead to page, ${from} to ${total}`} placeholder="Skip to" min={from} max={total} required value={no} disabled={disabled} onChange={(e) => setNo(e.target.value)} />
      <Button type="submit" variant="outline" disabled={disabled || !no}>Go</Button>
    </form>
  );
}

export default function Perform() {
  const book = useBook();
  const { ready, pos, listen, recap, steps, clip, newHere, turning } = useStage();
  const [adding, setAdding] = useState(false);
  const [waiting, setWaiting] = useState(false);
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
          <p className="mt-3 max-w-md text-muted-foreground">Add a PDF, an EPUB or a photo of a page, or pick a free book.</p>
          <Button className="mt-5" nativeButton={false} render={<Link href="/dashboard/library" />}>Go to the library</Button>
        </Section>
      </PageBody>
    );
  }

  const last = pos.page === book.pages.length - 1;
  const turnTo = async (i: number) => {
    unlock();
    if (book.pages[i]) return playAt({ page: i, seg: 0 });
    setWaiting(true);
    await nextPage();
    setWaiting(false);
  };
  const first = firstSpoken(book);
  const recappable = canRecap(heardText(book, pos));
  const early = !!first && lineNo(book, pos) < lineNo(book, first);

  return (
    <PageBody className="flex flex-col">
      <AddPage open={adding} onOpenChange={setAdding} />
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
            {!book.rest && <Button variant="outline" disabled={!!steps} onClick={() => setAdding(true)}><ImagePlus />Add a page</Button>}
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

      {(book.pages.length > 1 || book.rest) && (
        <>
          <nav aria-label="Pages" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm md:px-6 lg:px-8">
            <Button variant="ghost" size="icon" aria-label="Previous page" disabled={!!steps || pos.page === 0} onClick={() => turnTo(pos.page - 1)}><ChevronLeft /></Button>
            <label className="flex items-center gap-2">Page
              <NativeSelect aria-label="Page" value={pos.page} disabled={!!steps} onChange={(e) => turnTo(Number(e.target.value))}>
                {book.pages.map((p, i) => <NativeSelectOption key={p.id} value={i}>{pageNo(book, i)}</NativeSelectOption>)}
              </NativeSelect>
              {pageTotal(book) && <span className="text-muted-foreground">of {pageTotal(book)}</span>}
            </label>
            <Button variant="ghost" size="icon" aria-label="Next page" disabled={!!steps || waiting || (last && !book.rest)} onClick={() => turnTo(pos.page + 1)}>{waiting ? <LoaderCircle className="animate-spin" /> : <ChevronRight />}</Button>
            {book.rest?.total && book.rest.next + 1 < book.rest.total && <GoTo key={book.id} from={book.rest.next + 1} total={book.rest.total} disabled={!!steps || waiting || turning === book.id} />}
            {page.chapter && <span className="min-w-0 truncate font-script font-medium" lang={tag(book.lang)}>{page.chapter}</span>}
            <span role="status" className="text-muted-foreground">{turning === book.id ? "Getting the next page ready" : ""}</span>
            {book.pages.length > 1 && (
              <Button variant="ghost" className="ml-auto text-muted-foreground" disabled={!!steps || turning === book.id} onClick={() => {
                const undo = removePage(book.id, pos.page);
                if (undo) toast.add({ title: `Removed page ${pageNo(book, pos.page)}`, actionProps: { children: "Undo", onClick: undo } });
              }}>Remove this page</Button>
            )}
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
                {on && (
                  <div className="mr-4 mb-3 ml-14 flex flex-wrap gap-x-6 gap-y-1 sm:ml-[14.5rem]">
                    {first && <Link href="/dashboard/ask" onClick={() => (early ? goTo(first) : pause())} className="inline-flex items-center gap-2 text-sm font-medium text-link underline-offset-4 hover:underline max-md:min-h-11"><MessageCircle className="size-4 shrink-0" />{early ? `Ask ${nameOf(book, segAt(book, first)!.speaker)}, who first speaks at line ${lineNo(book, first)}` : "Stop here and ask someone"}</Link>}
                    <Link href="/dashboard/notes" onClick={pause} className="inline-flex items-center gap-2 text-sm font-medium text-link underline-offset-4 hover:underline max-md:min-h-11"><NotebookPen className="size-4 shrink-0" />Note a thought here</Link>
                  </div>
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
