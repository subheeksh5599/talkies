"use client";

import { LoaderCircle, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { lineNo, lineText, MOOD, nameOf, persona, segAt, step, tag, totalLines, voiceOf } from "@/lib/book";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { setSpeed, skip, toggle, useStage } from "@/lib/stage";
import { SPEEDS } from "@/lib/store";
import { Tile, useBook, Wave } from "./bits";

export default function PlayerBar() {
  const book = useBook();
  const { pos, listen, clip, playing, loading, steps, speed } = useStage();
  const seg = book && segAt(book, pos);
  if (!book || !seg) return null;
  const who = clip?.speaker ?? seg.speaker;
  const voice = clip?.kind === "voice" ? clip.key : voiceOf(book, who, listen)?.voice;
  const text = clip?.text ?? lineText(book, book.pages[pos.page], pos.seg, listen);
  const about = clip ? clip.label : MOOD[seg.emotion];

  return (
    <section aria-label="Player" className="shrink-0 border-t bg-card px-4 py-3 md:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 lg:grid-cols-[minmax(0,1.2fr)_auto_minmax(0,1fr)]">
        <div className="flex min-w-0 items-center gap-3">
          <Tile book={book} who={who} className="size-10" />
          <div className="min-w-0">
            <p className="flex items-baseline gap-2 text-sm">
              <span className="max-w-[60%] shrink-0 truncate font-medium">{nameOf(book, who)}</span>
              <span className="truncate text-xs text-muted-foreground">{about}{voice ? `, voiced by ${persona(voice).name}` : ""}</span>
            </p>
            <p className="truncate font-script text-sm" lang={tag(listen)}>{text}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-lg" className="hidden sm:inline-flex" onClick={() => skip(-1)} disabled={!!steps || !step(book, pos, -1)} aria-label="Previous line"><SkipBack /></Button>
          <Button size="icon-lg" className="size-11 rounded-full" onClick={toggle} disabled={!!steps} aria-label={playing ? "Pause" : "Play"}>
            {loading ? <LoaderCircle className="animate-spin" /> : playing ? <Pause className="fill-current" /> : <Play className="translate-x-px fill-current" />}
          </Button>
          <Button variant="ghost" size="icon-lg" onClick={() => skip(1)} disabled={!!steps || (!step(book, pos, 1) && !book.rest)} aria-label="Next line"><SkipForward /></Button>
        </div>
        <div className="col-span-2 flex min-w-0 items-center gap-4 lg:col-span-1">
          <Wave className="flex-1" />
          <span className="num shrink-0 text-xs text-muted-foreground">Line {lineNo(book, pos)} of {totalLines(book)}</span>
          <NativeSelect aria-label="Speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            {SPEEDS.map((s) => <NativeSelectOption key={s} value={s}>{s}×</NativeSelectOption>)}
          </NativeSelect>
        </div>
      </div>
    </section>
  );
}
