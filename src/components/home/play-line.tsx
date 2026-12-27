"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// one line at a time, whichever button started it
let current: HTMLAudioElement | null = null;

/** Plays one recorded line of the sample page. `children` is what moves while it is speaking. */
export default function PlayLine({ src, label, className, children }: { src: string; label: string; className?: string; children?: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const a = audio.current;
    return () => a?.pause();
  }, []);

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    if (current && current !== a) current.pause();
    current = a;
    a.currentTime = 0;
    a.play().catch(() => setOn(false));
  }

  return (
    <button type="button" className={className} data-on={on || undefined} aria-label={`${on ? "Stop" : "Hear"} ${label}`} onClick={toggle}>
      <audio ref={audio} src={src} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} />
      <span className="h-play" aria-hidden="true">{on ? <Pause /> : <Play />}</span>
      {children}
    </button>
  );
}
