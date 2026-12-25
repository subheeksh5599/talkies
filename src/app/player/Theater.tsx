"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./theater.module.css";
import { LANGS, type Book, type CastMember, type Emotion, type Lang, type Page, type Segment, type Voice } from "@/lib/types";
import { loadBooks, loadCurrent, newId, saveBooks, saveCurrent } from "@/lib/store";

const PALETTE = ["#f2b23a", "#e8705e", "#72b7ec", "#9fd47f", "#cf93ec", "#ecaa6f", "#63d3c3", "#ecd56f"];
const EMOJI: Record<Emotion, string> = {
  calm: "calm", warm: "warm", tender: "tender", joy: "joyful", excited: "excited", sad: "sad",
  fear: "afraid", anger: "angry", menace: "menacing", whisper: "whispering", pain: "in pain",
};

type Step = "read" | "direct" | "cast" | "voice" | "translate" | "recap";
type Busy = { steps: { key: Step; label: string; done?: boolean; ms?: number }[]; note?: string } | null;
type Pos = { page: number; seg: number };
type ApiError = { error: string; step?: string };

const SILENT = "data:audio/mpeg;base64,SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYzLjEuMTAxAAAAAAAAAAAAAAD/84TAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAACoABtbW1tbW1tbW1tbW1tbW1tbW1tkpKSkpKSkpKSkpKSkpKSkpKSkpK2tra2tra2tra2tra2tra2tra2ttvb29vb29vb29vb29vb29vb29vb//////////////////////////8AAAAATGF2YzYzLjEuAAAAAAAAAAAAAAAAJARQAAAAAAAAAqC9PynlAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/80TEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy7/80TEUwAAA0gAAAAAMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy7/80TEpgAAA0gAAAAAMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80TErAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80TErAAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=";
const clock = () => performance.now();
const wallClock = () => Date.now();

function personaLabel(v?: Voice) {
  if (!v) return "not cast";
  const [name, , ...style] = v.voice.split("_");
  return `${name[0].toUpperCase()}${name.slice(1)} · ${style.join(" ")}`;
}

async function api<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) {
    let err: ApiError = { error: `HTTP ${res.status}` };
    try { err = await res.json(); } catch {}
    throw Object.assign(new Error(err.error), { step: err.step });
  }
  return res.json() as Promise<T>;
}

export default function Theater() {
  const [books, setBooks] = useState<Book[]>([]);
  const [bookId, setBookId] = useState<string | null>(null);
  const [listen, setListen] = useState<Lang>("hi-IN");
  const [pos, setPos] = useState<Pos>({ page: 0, seg: 0 });
  const [playing, setPlaying] = useState(false);
  const [loadingLine, setLoadingLine] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [recapText, setRecapText] = useState<string | null>(null);
  const [showPage, setShowPage] = useState(false);
  const [drag, setDrag] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlocked = useRef(false);
  // iOS Safari only lets an element play later, after awaits, if it first played inside a tap.
  const unlock = () => {
    const a = audioRef.current;
    if (!a || unlocked.current) return;
    unlocked.current = true;
    a.src = SILENT;
    a.play().catch(() => {});
  };
  const cache = useRef(new Map<string, Promise<string>>());
  const playToken = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const newBookRef = useRef(false);
  const scriptRef = useRef<HTMLDivElement>(null);

  const book = useMemo(() => books.find((b) => b.id === bookId) ?? null, [books, bookId]);
  const bookRef = useRef<Book | null>(null);
  const listenRef = useRef(listen);
  useEffect(() => {
    bookRef.current = book;
  }, [book]);
  useEffect(() => {
    listenRef.current = listen;
  }, [listen]);
  const playAtRef = useRef<(p: Pos) => void>(() => {});

  // ---------- boot: sample book + saved books ----------
  useEffect(() => {
    let alive = true;
    (async () => {
      const saved = loadBooks();
      let sample: Book | null = null;
      try {
        sample = await fetch("/sample/ma/book.json").then((r) => r.json());
      } catch {}
      if (!alive) return;
      const list = [...saved];
      if (sample && !list.some((b) => b.id === sample!.id)) list.push(sample);
      setBooks(list);
      const cur = loadCurrent();
      const pick = list.find((b) => b.id === cur) ?? list.find((b) => b.id === "sample-ma") ?? list[0];
      if (pick) {
        setBookId(pick.id);
        setListen(pick.lang);
      }
    })();
    const a = new Audio();
    a.preload = "auto";
    audioRef.current = a;
    return () => {
      alive = false;
      a.pause();
    };
  }, []);

  const persist = useCallback((next: Book[]) => {
    setBooks(next);
    saveBooks(next.filter((b) => b.id !== "sample-ma" || b.pages.length > 1));
  }, []);

  const updateBook = useCallback(
    (id: string, fn: (b: Book) => Book) => {
      setBooks((prev) => {
        const next = prev.map((b) => (b.id === id ? fn(b) : b));
        saveBooks(next.filter((b) => b.id !== "sample-ma" || b.pages.length > 1));
        return next;
      });
    },
    [],
  );

  // ---------- voices ----------
  const voiceFor = useCallback((b: Book, speaker: string, lang: Lang): Voice | undefined => {
    if (speaker !== "narrator") {
      const c = b.cast.find((x) => x.id === speaker);
      const v = c?.voices[lang];
      if (v) return v;
    }
    return b.narrator[lang];
  }, []);

  const lineText = (p: Page, i: number, lang: Lang, b: Book) =>
    lang === b.lang ? p.segments[i].text : p.translated?.[lang]?.[i] ?? p.segments[i].text;

  const urlFor = useCallback(
    (b: Book, pageIdx: number, segIdx: number, lang: Lang): Promise<string> => {
      const page = b.pages[pageIdx];
      const seg = page.segments[segIdx];
      if (seg.audio && lang === b.lang) return Promise.resolve(seg.audio);
      const v = voiceFor(b, seg.speaker, lang);
      if (!v) return Promise.reject(Object.assign(new Error("No voice cast for this language yet."), { step: "cast" }));
      const text = lineText(page, segIdx, lang, b);
      const key = [v.voice, v.pitch, lang, seg.emotion, text].join("|");
      let p = cache.current.get(key);
      if (!p) {
        p = fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice: v.voice, lang, emotion: seg.emotion, pitch: v.pitch }),
        }).then(async (r) => {
          if (!r.ok) {
            let e: ApiError = { error: `HTTP ${r.status}` };
            try { e = await r.json(); } catch {}
            throw Object.assign(new Error(e.error), { step: e.step ?? "voice" });
          }
          return URL.createObjectURL(await r.blob());
        });
        p.catch(() => cache.current.delete(key));
        cache.current.set(key, p);
      }
      return p;
    },
    [voiceFor],
  );

  const nextPos = (b: Book, p: Pos): Pos | null => {
    if (p.seg + 1 < b.pages[p.page].segments.length) return { page: p.page, seg: p.seg + 1 };
    if (p.page + 1 < b.pages.length) return { page: p.page + 1, seg: 0 };
    return null;
  };

  const playAt = useCallback(
    async (p: Pos) => {
      const b = bookRef.current;
      const a = audioRef.current;
      if (!b || !a || !b.pages[p.page]?.segments[p.seg]) return;
      const token = ++playToken.current;
      setPos(p);
      setPlaying(true);
      setError(null);
      setLoadingLine(true);
      try {
        const lang = listenRef.current;
        const url = await urlFor(b, p.page, p.seg, lang);
        if (token !== playToken.current) return;
        // warm the next three lines while this one plays
        let q: Pos | null = p;
        for (let k = 0; k < 3; k++) {
          q = q && nextPos(b, q);
          if (q) urlFor(b, q.page, q.seg, lang).catch(() => {});
        }
        a.src = url;
        a.onended = () => {
          if (token !== playToken.current) return;
          const n = nextPos(bookRef.current!, p);
          if (n) playAtRef.current(n);
          else setPlaying(false);
        };
        await a.play();
      } catch (e) {
        if (token !== playToken.current) return;
        const err = e as Error & { step?: string };
        if (err.name === "NotAllowedError") {
          setPlaying(false);
        } else {
          setError(`${err.step ? `[${err.step}] ` : ""}${err.message}`);
          setPlaying(false);
        }
      } finally {
        if (token === playToken.current) setLoadingLine(false);
      }
    },
    [urlFor],
  );

  useEffect(() => {
    playAtRef.current = playAt;
  }, [playAt]);

  const pause = () => {
    playToken.current++;
    audioRef.current?.pause();
    setPlaying(false);
    setLoadingLine(false);
  };

  const toggle = () => {
    if (playing) return pause();
    unlock();
    const a = audioRef.current;
    if (a && a.src && a.src !== SILENT && !a.ended && a.currentTime > 0 && !recapText) {
      a.play();
      setPlaying(true);
      return;
    }
    playAt(pos);
  };

  // keep the current line in view
  useEffect(() => {
    const el = scriptRef.current?.querySelector(`[data-seg="${pos.page}-${pos.seg}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [pos]);

  // ---------- listen in another language ----------
  const translateBook = async (b: Book, lang: Lang, pageIdxs?: number[]) => {
    const idxs = pageIdxs ?? b.pages.map((_, i) => i);
    let working = b;
    for (const i of idxs) {
      const page = working.pages[i];
      if (lang === working.lang || page.translated?.[lang]) continue;
      const r = await api<{ texts: string[]; narrator: Voice; picks: Record<string, Voice> }>("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          texts: page.segments.map((s) => s.text),
          from: working.lang,
          to: lang,
          cast: working.cast,
          opening: working.pages[0].text.slice(0, 400),
        }),
      });
      working = {
        ...working,
        narrator: { [lang]: working.narrator[lang] ?? r.narrator, ...working.narrator },
        cast: working.cast.map((c) => (c.voices[lang] || !r.picks[c.id] ? c : { ...c, voices: { ...c.voices, [lang]: r.picks[c.id] } })),
        pages: working.pages.map((p, k) => (k === i ? { ...p, translated: { ...(p.translated ?? {}), [lang]: r.texts } } : p)),
      };
    }
    const done = working;
    bookRef.current = done;
    setBooks((prev) => {
      const next = prev.map((x) => (x.id === done.id ? done : x));
      saveBooks(next.filter((x) => x.id !== "sample-ma" || x.pages.length > 1));
      return next;
    });
    return done;
  };


  // ---------- add a page ----------
  const performPage = async (file: Blob, opts: { asNewBook: boolean }) => {
      pause();
      setError(null);
      setRecapText(null);
      const steps: NonNullable<Busy>["steps"] = [
        { key: "read", label: "Reading the page" },
        { key: "direct", label: "Directing every line" },
        { key: "cast", label: "Casting voices" },
        { key: "voice", label: "First line on air" },
      ];
      const mark = (key: Step, ms?: number) =>
        setBusy((b) => (b ? { ...b, steps: b.steps.map((s) => (s.key === key ? { ...s, done: true, ms } : s)) } : b));
      setBusy({ steps });
      try {
        const t0 = clock();
        const form = new FormData();
        form.append("file", file, "page.jpg");
        const current = opts.asNewBook ? null : bookRef.current;
        if (current) form.append("language", current.lang);
        const read = await api<{ paragraphs: string[]; lang: Lang }>("/api/read", { method: "POST", body: form });
        const readMs = Math.round(clock() - t0);
        mark("read", readMs);

        let target: Book =
          current ?? {
            id: newId(),
            title: read.paragraphs.join(" ").split(/\s+/).slice(0, 5).join(" ") + "…",
            lang: read.lang,
            narrator: {},
            cast: [],
            pages: [],
          };
        const previous = target.pages.at(-1)?.text ?? "";
        const d = await api<{
          segments: Segment[];
          newCast: CastMember[];
          narrator: Voice;
          timings: { directMs: number; castMs: number };
        }>("/api/direct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paragraphs: read.paragraphs,
            lang: target.lang,
            cast: target.cast,
            narrator: target.narrator[target.lang],
            previous,
          }),
        });
        mark("direct", d.timings.directMs);
        mark("cast", d.timings.castMs);

        const page: Page = {
          id: newId(),
          text: read.paragraphs.join("\n\n"),
          segments: d.segments,
          addedAt: wallClock(),
          timings: { readMs, directMs: d.timings.directMs, castMs: d.timings.castMs },
        };
        target = {
          ...target,
          narrator: { ...target.narrator, [target.lang]: d.narrator },
          cast: [...target.cast, ...d.newCast],
          pages: [...target.pages, page],
        };
        const finalBook = target;
        setBooks((prev) => {
          const exists = prev.some((b) => b.id === finalBook.id);
          const next = exists ? prev.map((b) => (b.id === finalBook.id ? finalBook : b)) : [finalBook, ...prev];
          saveBooks(next.filter((b) => b.id !== "sample-ma" || b.pages.length > 1));
          return next;
        });
        setBookId(finalBook.id);
        saveCurrent(finalBook.id);
        bookRef.current = finalBook;
        let lang = listenRef.current;
        if (!current) {
          lang = finalBook.lang;
          setListen(lang);
          listenRef.current = lang;
        } else if (lang !== finalBook.lang) {
          await translateBook(finalBook, lang, [finalBook.pages.length - 1]);
        }
        const p = { page: bookRef.current!.pages.length - 1, seg: 0 };
        await urlFor(bookRef.current!, p.page, 0, lang);
        mark("voice", Math.round(clock() - t0));
        setTimeout(() => setBusy(null), 700);
        playAt(p);
      } catch (e) {
        const err = e as Error & { step?: string };
        setBusy(null);
        setError(`${err.step ? `[${err.step}] ` : ""}${err.message}`);
      }
  };

  const changeListen = async (lang: Lang) => {
    unlock();
    pause();
    setRecapText(null);
    setListen(lang);
    listenRef.current = lang;
    const b = bookRef.current;
    if (!b || lang === b.lang) return;
    setBusy({ steps: [{ key: "translate", label: `Translating and recasting in ${LANGS.find((l) => l.code === lang)?.name}` }] });
    try {
      await translateBook(b, lang, [pos.page]);
      setBusy(null);
      playAt({ page: pos.page, seg: 0 });
      // the rest of the book translates in the background
      if (b.pages.length > 1) translateBook(bookRef.current!, lang).catch(() => {});
    } catch (e) {
      const err = e as Error & { step?: string };
      setBusy(null);
      setError(`${err.step ? `[${err.step}] ` : ""}${err.message}`);
    }
  };

  // ---------- previously on ----------
  const playRecap = async () => {
    unlock();
    const b = bookRef.current;
    if (!b) return;
    pause();
    setError(null);
    setBusy({ steps: [{ key: "recap", label: "Writing “previously on…”" }, { key: "voice", label: "Narrator on air" }] });
    try {
      const story = b.pages.map((p) => p.segments.map((s) => s.text).join(" ")).join("\n\n");
      const lang = listenRef.current;
      const r = await api<{ text: string }>("/api/recap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story, lang, title: b.title }),
      });
      setBusy((s) => (s ? { ...s, steps: s.steps.map((x) => (x.key === "recap" ? { ...x, done: true } : x)) } : s));
      const v = b.narrator[lang];
      if (!v) throw Object.assign(new Error("No narrator voice for this language yet."), { step: "cast" });
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: r.text, voice: v.voice, lang, emotion: "warm", pitch: v.pitch }),
      });
      if (!res.ok) {
        const e = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as ApiError;
        throw Object.assign(new Error(e.error), { step: e.step ?? "voice" });
      }
      const url = URL.createObjectURL(await res.blob());
      setBusy(null);
      setRecapText(r.text);
      const a = audioRef.current!;
      const token = ++playToken.current;
      a.src = url;
      setPlaying(true);
      a.onended = () => {
        if (token !== playToken.current) return;
        setRecapText(null);
        playAt({ page: b.pages.length - 1, seg: 0 });
      };
      await a.play();
    } catch (e) {
      const err = e as Error & { step?: string };
      setBusy(null);
      setError(`${err.step ? `[${err.step}] ` : ""}${err.message}`);
    }
  };

  const nextSamplePage = async () => {
    unlock();
    const b = bookRef.current;
    if (!b?.nextImage) return;
    const blob = await fetch(b.nextImage).then((r) => r.blob());
    updateBook(b.id, (x) => ({ ...x, nextImage: undefined }));
    bookRef.current = { ...b, nextImage: undefined };
    performPage(blob, { asNewBook: false });
  };

  const onFile = (f?: File | null) => {
    if (!f) return;
    performPage(f, { asNewBook: newBookRef.current || !bookRef.current });
    newBookRef.current = false;
    if (fileRef.current) fileRef.current.value = "";
  };

  const pick = (asNew: boolean) => {
    unlock();
    newBookRef.current = asNew;
    fileRef.current?.click();
  };

  const openBook = (id: string) => {
    pause();
    setRecapText(null);
    setBookId(id);
    saveCurrent(id);
    const b = books.find((x) => x.id === id);
    if (b) {
      setListen(b.lang);
      setPos({ page: 0, seg: 0 });
    }
  };

  const removeBook = (id: string) => {
    if (!confirm("Remove this book from this device?")) return;
    const next = books.filter((b) => b.id !== id);
    persist(next);
    if (bookId === id) setBookId(next[0]?.id ?? null);
  };

  // ---------- render ----------
  const page = book?.pages[pos.page];
  const seg = page?.segments[pos.seg];
  const speaker = seg && book ? (seg.speaker === "narrator" ? null : book.cast.find((c) => c.id === seg.speaker)) : null;
  const colorOf = (id: string) => {
    if (!book || id === "narrator") return "var(--muted)";
    const i = book.cast.findIndex((c) => c.id === id);
    return PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
  };
  const totalLines = book?.pages.reduce((n, p) => n + p.segments.length, 0) ?? 0;
  const lineNo = book ? book.pages.slice(0, pos.page).reduce((n, p) => n + p.segments.length, 0) + pos.seg + 1 : 0;
  const langName = (l: Lang) => LANGS.find((x) => x.code === l)?.name ?? l;

  return (
    <div
      className={styles.shell}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0]); }}
    >
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,application/pdf" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />

      <header className={styles.top}>
        <div className={styles.brand}>
          <span className={styles.bulbs} aria-hidden />
          <h1>Talkies</h1>
        </div>
        <p className={styles.tagline}>Photograph a page. Hear it performed.</p>
        <label className={styles.listen}>
          <span>Listen in</span>
          <select value={listen} onChange={(e) => changeListen(e.target.value as Lang)} disabled={!book || !!busy}>
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native} · {l.name}{book && l.code === book.lang ? " (book)" : ""}
              </option>
            ))}
          </select>
        </label>
      </header>

      <main className={styles.main}>
        <section className={styles.stage}>
          <div className={styles.nowCard} style={{ ["--who" as string]: seg ? colorOf(seg.speaker) : "var(--muted)" }}>
            {recapText ? (
              <>
                <div className={styles.whoRow}>
                  <span className={styles.whoName}>Previously on…</span>
                  <span className={styles.persona}>{personaLabel(book?.narrator[listen])}</span>
                </div>
                <p className={styles.nowLine}>{recapText}</p>
              </>
            ) : seg && book && page ? (
              <>
                <div className={styles.whoRow}>
                  <span className={styles.whoName}>{speaker ? speaker.name : "Narrator"}</span>
                  <span className={styles.mood}>{EMOJI[seg.emotion]}</span>
                  <span className={styles.persona}>{personaLabel(voiceFor(book, seg.speaker, listen))}</span>
                </div>
                <p className={styles.nowLine} lang={listen.slice(0, 2)}>{lineText(page, pos.seg, listen, book)}</p>
              </>
            ) : (
              <p className={styles.nowLine}>Photograph a page of any book to begin.</p>
            )}
            <div className={`${styles.eq} ${playing && !loadingLine ? styles.eqOn : ""}`} aria-hidden>
              {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 97) % 700}ms` }} />)}
            </div>
            <div className={styles.controls}>
              <button className={styles.ctl} onClick={() => book && pos.seg > 0 && playAt({ ...pos, seg: pos.seg - 1 })} disabled={!book || pos.seg === 0} aria-label="Previous line">‹</button>
              <button className={styles.play} onClick={toggle} disabled={!book || !!busy} aria-label={playing ? "Pause" : "Play"}>
                {playing ? (loadingLine ? <span className={styles.spin} /> : "❚❚") : "▶"}
              </button>
              <button className={styles.ctl} onClick={() => { const n = book && nextPos(book, pos); if (n) playAt(n); }} disabled={!book || !nextPos(book, pos)} aria-label="Next line">›</button>
              <span className={styles.count}>{book ? `line ${lineNo} of ${totalLines} · page ${pos.page + 1} of ${book.pages.length}` : ""}</span>
            </div>
          </div>

          {book && (
            <div className={styles.cast}>
              <div className={`${styles.castCard} ${seg?.speaker === "narrator" && playing ? styles.speaking : ""}`} style={{ ["--who" as string]: "var(--muted)" }}>
                <b>Narrator</b>
                <span>{personaLabel(book.narrator[listen])}</span>
              </div>
              {book.cast.map((c) => (
                <div key={c.id} className={`${styles.castCard} ${seg?.speaker === c.id && playing ? styles.speaking : ""}`} style={{ ["--who" as string]: colorOf(c.id) }}>
                  <b>{c.name}</b>
                  <span>{personaLabel(c.voices[listen])}</span>
                  <em>{c.age} · {c.traits}</em>
                </div>
              ))}
            </div>
          )}

          <div className={styles.actions}>
            <button className={styles.primary} onClick={() => pick(false)} disabled={!!busy}>
              {book ? "Photograph the next page" : "Photograph a page"}
            </button>
            {book?.nextImage && (
              <button className={styles.secondary} onClick={nextSamplePage} disabled={!!busy}>Perform the next page live</button>
            )}
            {book && book.pages.length > 0 && (
              <button className={styles.secondary} onClick={playRecap} disabled={!!busy}>Previously on…</button>
            )}
            <button className={styles.ghost} onClick={() => pick(true)} disabled={!!busy}>Start a new book</button>
          </div>

          {error && (
            <div className={styles.error} role="alert">
              <b>Stopped.</b> {error}
              <button onClick={() => setError(null)} aria-label="Dismiss">×</button>
            </div>
          )}

          {busy && (
            <div className={styles.busy} role="status">
              {busy.steps.map((s) => (
                <div key={s.key} className={s.done ? styles.stepDone : styles.step}>
                  <span className={styles.dot} />
                  {s.label}
                  {s.ms !== undefined && <small>{(s.ms / 1000).toFixed(1)}s</small>}
                </div>
              ))}
            </div>
          )}

          {books.length > 0 && (
            <div className={styles.shelf}>
              <h3>Your shelf</h3>
              {books.map((b) => (
                <div key={b.id} className={`${styles.shelfItem} ${b.id === bookId ? styles.shelfOn : ""}`}>
                  <button onClick={() => openBook(b.id)}>
                    <b lang={b.lang.slice(0, 2)}>{b.title}</b>
                    <span>{langName(b.lang)} · {b.pages.length} page{b.pages.length === 1 ? "" : "s"} · {b.cast.length} voices + narrator</span>
                  </button>
                  {b.id !== "sample-ma" && <button className={styles.x} onClick={() => removeBook(b.id)} aria-label="Remove book">×</button>}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.script} ref={scriptRef}>
          {book ? (
            <>
              <div className={styles.scriptHead}>
                <div>
                  <h2 lang={book.lang.slice(0, 2)}>{book.title}</h2>
                  {book.source && <p className={styles.source}>{book.source}</p>}
                  {book.recorded && pos.page === 0 && listen === book.lang && (
                    <p className={styles.source}>Page 1 plays a saved performance recorded on {book.recorded.at}; every later page is performed live.</p>
                  )}
                </div>
                {page?.image && (
                  <button className={styles.ghost} onClick={() => setShowPage((s) => !s)}>{showPage ? "Hide the page" : "Show the page"}</button>
                )}
              </div>
              {showPage && page?.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.pageImg} src={page.image} alt="The printed page being performed" />
              )}
              {book.pages.map((p, pi) => (
                <div key={p.id} className={styles.pageBlock}>
                  <div className={styles.pageTag}>
                    Page {pi + 1}
                    {p.timings?.readMs !== undefined && (
                      <small>read {(p.timings.readMs / 1000).toFixed(1)}s · directed {((p.timings.directMs ?? 0) / 1000).toFixed(1)}s · cast {((p.timings.castMs ?? 0) / 1000).toFixed(1)}s</small>
                    )}
                  </div>
                  {p.segments.map((s, si) => {
                    const on = pos.page === pi && pos.seg === si;
                    const who = s.speaker === "narrator" ? null : book.cast.find((c) => c.id === s.speaker);
                    return (
                      <button
                        key={si}
                        data-seg={`${pi}-${si}`}
                        className={`${styles.line} ${who ? styles.lineChar : styles.lineNarr} ${on ? styles.lineOn : ""}`}
                        style={{ ["--who" as string]: colorOf(s.speaker) }}
                        onClick={() => { unlock(); playAt({ page: pi, seg: si }); }}
                      >
                        {who && <span className={styles.lineWho}>{who.name}<i>{EMOJI[s.emotion]}</i></span>}
                        <span lang={listen.slice(0, 2)}>{lineText(p, si, listen, book)}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </>
          ) : (
            <div className={styles.empty}>
              <p>Drop a photo of a book page here, or use the button.</p>
            </div>
          )}
        </section>
      </main>

      {drag && <div className={styles.drop}>Drop the page to perform it</div>}
    </div>
  );
}
