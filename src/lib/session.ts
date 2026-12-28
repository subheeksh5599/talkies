// The phone's lock screen, headphones and media keys: what is playing, and the buttons that move it.

import { nameOf } from "./book";
import { currentBook, pause, skip, toggle, useStage } from "./stage";

export function followMediaKeys(): () => void {
  if (!("mediaSession" in navigator)) return () => {};
  const m = navigator.mediaSession;
  const on = (action: MediaSessionAction, run: (() => void) | null) => {
    try {
      m.setActionHandler(action, run);
    } catch {} // a browser may not know every button
  };
  const show = () => {
    const s = useStage.getState();
    const b = currentBook(s);
    if (!b) return;
    const who = nameOf(b, s.clip?.speaker ?? b.pages[s.pos.page]?.segments[s.pos.seg]?.speaker ?? "narrator");
    if (m.metadata?.title !== who || m.metadata.album !== b.title) m.metadata = new MediaMetadata({ title: who, artist: "Talkies", album: b.title });
    m.playbackState = s.playing ? "playing" : "paused";
  };
  on("play", () => { if (!useStage.getState().playing) toggle(); });
  on("pause", pause);
  on("previoustrack", () => skip(-1));
  on("nexttrack", () => skip(1));
  show();
  const stop = useStage.subscribe(show);
  return () => {
    stop();
    for (const a of ["play", "pause", "previoustrack", "nexttrack"] as const) on(a, null);
  };
}
