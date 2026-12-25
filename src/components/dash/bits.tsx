"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { nameOf, NARRATOR } from "@/lib/book";
import { audioEl, currentBook, useStage } from "@/lib/stage";
import { cn } from "@/lib/utils";
import { waveform } from "@/lib/waveform";
import type { Book } from "@/lib/types";

/** Every role keeps one ink colour, in the order they joined the book. */
export function inkOf(b: Book, who: string) {
  if (who === NARRATOR) return "var(--role-narrator)";
  const i = b.cast.findIndex((c) => c.id === who);
  return `var(--role-${(Math.max(0, i) % 8) + 1})`;
}

/** First written letter of a name, vowel signs included. */
const initial = (name: string) => {
  const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return [...seg.segment(name)][0]?.segment ?? "?";
};

export function Tile({ book, who, className }: { book: Book; who: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-8 shrink-0 place-items-center rounded-md font-script text-sm font-semibold text-primary-foreground", className)}
      style={{ background: inkOf(book, who) }}
    >
      {initial(nameOf(book, who))}
    </span>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--foreground)" />
      <rect x="7" y="7" width="18" height="18" rx="4.8" fill="none" stroke="var(--lamp)" strokeWidth="1.6" />
      {[12, 20].flatMap((x) => [12, 20].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="var(--lamp)" />))}
    </svg>
  );
}

export const useBook = () => useStage(currentBook);

export function PageBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 py-6 md:px-8", className)}>{children}</div>;
}

/** Shown until the books have been read from this device. */
export function Loading() {
  return (
    <PageBody>
      <div role="status" aria-label="Loading your books" className="flex flex-col gap-4">
        {["w-1/3", "w-full", "w-5/6", "w-full", "w-2/3"].map((w, i) => <div key={i} className={cn("h-6 rounded-md bg-muted", w)} />)}
      </div>
    </PageBody>
  );
}

const never = () => () => {};
/** True once the browser can record sound; false in the server html. */
export const useCanRecord = () =>
  useSyncExternalStore(never, () => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia, () => false);

export function draw(canvas: HTMLCanvasElement, bars: number[], at: number, ink: string, rest: string) {
  const dpr = window.devicePixelRatio || 1;
  const { clientWidth: w, clientHeight: h } = canvas;
  if (canvas.width !== Math.round(w * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const c = canvas.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const gap = w / bars.length;
  bars.forEach((v, i) => {
    const bh = Math.max(2, v * h);
    c.fillStyle = i / bars.length < at ? ink : rest;
    c.fillRect(i * gap, (h - bh) / 2, Math.max(1, gap - 2), bh);
  });
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The loudness of the clip on air, filled as it plays. Click to jump within it. */
export function Wave({ className }: { className?: string }) {
  const url = useStage((s) => s.url);
  const playing = useStage((s) => s.playing);
  const ref = useRef<HTMLCanvasElement>(null);
  const [got, setGot] = useState<{ url: string; bars: number[] } | null>(null);
  const [time, setTime] = useState({ at: 0, of: 0 });

  useEffect(() => {
    if (!url) return;
    let live = true;
    waveform(url).then((bars) => live && setGot({ url, bars })).catch(() => {});
    return () => { live = false; };
  }, [url]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--foreground");
    const rest = css.getPropertyValue("--field-edge");
    let raf = 0;
    const frame = () => {
      const a = audioEl();
      const of = a && url && Number.isFinite(a.duration) ? a.duration : 0;
      const at = of ? a!.currentTime : 0;
      draw(canvas, got && got.url === url ? got.bars : Array(72).fill(0), of ? at / of : 0, ink, rest);
      setTime((t) => (Math.floor(t.at) === Math.floor(at) && t.of === of ? t : { at, of }));
      if (playing) raf = requestAnimationFrame(frame);
    };
    frame();
    const again = new ResizeObserver(frame);
    again.observe(canvas);
    return () => { cancelAnimationFrame(raf); again.disconnect(); };
  }, [got, url, playing]);

  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <canvas
        ref={ref}
        aria-hidden="true"
        className="h-8 min-w-0 flex-1"
        onClick={(e) => {
          const a = audioEl();
          const r = e.currentTarget.getBoundingClientRect();
          if (a && url && Number.isFinite(a.duration)) a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
        }}
      />
      <span className="num w-20 shrink-0 text-right text-xs text-muted-foreground">{time.of ? `${clock(time.at)} / ${clock(time.of)}` : ""}</span>
    </div>
  );
}
