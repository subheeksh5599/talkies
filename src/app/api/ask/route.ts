import { NextResponse } from "next/server";
import { hear } from "@/lib/ear";
import { answerAs, voiceFor, type At, type Turn } from "@/lib/character";
import { speak } from "@/lib/voice";
import { identifyLanguage } from "@/lib/reader";
import { fail } from "@/lib/http";
import { LANGS, type Book, type Lang } from "@/lib/types";

export const maxDuration = 60;

const MAX_AUDIO = 4 * 1024 * 1024; // a 30 s phone recording is far smaller
const isLang = (l: unknown): l is Lang => LANGS.some((x) => x.code === l);
const bad = (error: string) => NextResponse.json({ error, step: "input" }, { status: 400 });

/**
 * Ask a character a question, by voice or text.
 * multipart/form-data: `audio` (recording, optional) or `question` (text), and `payload` (JSON):
 *   { book, at: {page, seg}, character: castId, listen: Lang, history?: [{q, a}] }
 * Returns JSON: question, questionLang, answer, emotion, voice, audio (base64 mp3), ms.
 */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    let p: { book: Book; at: At; character: string; listen: Lang; history?: Turn[] };
    try {
      p = JSON.parse(String(form.get("payload") ?? ""));
    } catch {
      return bad("payload must be JSON.");
    }
    const book = p?.book;
    if (!book || !Array.isArray(book.pages) || !Array.isArray(book.cast) || !isLang(book.lang)) return bad("Send the book.");
    if (!isLang(p.listen)) return bad("Unknown listening language.");
    const character = book.cast.find((c) => c.id === p.character);
    if (!character) return bad(`No character "${p.character}" in this book.`);
    const at: At = { page: Math.trunc(Number(p.at?.page)), seg: Math.trunc(Number(p.at?.seg)) };
    if (!(at.page >= 0 && at.page < book.pages.length && at.seg >= 0 && at.seg < (book.pages[at.page]?.segments.length ?? 0))) {
      return bad("The reading position is outside the book.");
    }
    const appeared = book.pages.some((pg, pi) => pi <= at.page && pg.segments.some((s, si) => s.speaker === character.id && (pi < at.page || si <= at.seg)));
    if (!appeared) return bad(`${character.name} hasn't spoken yet at this point in the story.`);

    const ms: Record<string, number> = {};
    let question = String(form.get("question") ?? "").trim();
    let questionLang: Lang | null = null;
    const audio = form.get("audio");
    if (audio instanceof Blob && audio.size > 0) {
      if (audio.size > MAX_AUDIO) return bad("Recording is too long. Keep questions under 30 seconds.");
      const names = book.cast.map((c) => c.name);
      const heard = await hear(audio, { names });
      ms.hear = heard.ms;
      question = heard.text;
      questionLang = heard.lang;
      // Name biasing can make silence come back as a lone name. A lone name is not a question.
      const bare = question.replace(/[\s\p{P}]+/gu, "");
      if (!bare || names.some((n) => n.replace(/[\s\p{P}]+/gu, "") === bare)) {
        return NextResponse.json({ error: "Didn't catch a question in that recording. Try again a little closer to the mic.", step: "hearing" }, { status: 422 });
      }
    }
    if (!question) return bad("Ask something, by voice or text.");
    if (question.length > 500) return bad("Keep the question under 500 characters.");

    // Answer in the language the question was asked in.
    if (!questionLang) {
      const t0 = Date.now();
      questionLang = await identifyLanguage(question).catch(() => p.listen);
      ms.language = Date.now() - t0;
    }
    const lang = questionLang;
    const history = Array.isArray(p.history) ? p.history.filter((t) => t && typeof t.q === "string" && typeof t.a === "string") : [];
    const reply = await answerAs({ book, character, at, question, lang, history });
    ms.think = reply.ms;

    const v = voiceFor(book, character, lang, p.listen);
    if (!v) return NextResponse.json({ error: `${character.name} has no voice yet.`, step: "voice" }, { status: 409 });
    const t = Date.now();
    const mp3 = await speak({ text: reply.answer, voice: v.voice, lang, emotion: reply.emotion, pitch: v.pitch });
    ms.voice = Date.now() - t;

    return NextResponse.json({
      question,
      questionLang: lang,
      answer: reply.answer,
      emotion: reply.emotion,
      voice: v.voice,
      model: reply.model,
      audio: mp3.toString("base64"),
      ms,
    });
  } catch (e) {
    return fail(e);
  }
}
