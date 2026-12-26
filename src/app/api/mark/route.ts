import { NextResponse } from "next/server";
import { hasSpoken, lineNo, nameOf, NARRATOR, voiceFor, type Pos } from "@/lib/book";
import { hear, heardNothing } from "@/lib/ear";
import { fail } from "@/lib/http";
import { count } from "@/lib/limit";
import { bad, isBook, isLang, MAX_AUDIO, positionIn } from "@/lib/input";
import { markAnswer, MOOD_OF, type Question } from "@/lib/quiz";
import { answerLanguage } from "@/lib/reader";
import type { Book, Lang } from "@/lib/types";
import { speak } from "@/lib/voice";

export const maxDuration = 60;

/**
 * Mark an answer to one question, by voice or text. The person who asked it replies.
 * multipart/form-data: `audio` (recording, optional) or `answer` (text), and `payload` (JSON):
 *   { book, at: {page, seg}, card: { asker, question, answer, line }, asked: Lang, listen: Lang, tryAgain?: boolean }
 * With tryAgain, a miss comes back with only said, lang, mark and ms, so the answer is not given away.
 * Returns JSON: said, lang, mark ("right" | "partly" | "missed"), reply, emotion, voice, audio (base64 mp3), ms.
 */
export async function POST(req: Request) {
  try {
    count(req, "think");
    const form = await req.formData();
    let p: { book: Book; at: Pos; card: Question; asked: Lang; listen: Lang; tryAgain?: boolean };
    try {
      p = JSON.parse(String(form.get("payload") ?? ""));
    } catch {
      return bad("payload must be JSON.");
    }
    const { book, card } = p ?? {};
    if (!isBook(book)) return bad("Send the book.");
    if (!isLang(p.listen) || !isLang(p.asked)) return bad("Unknown language.");
    const at = positionIn(book, p.at);
    if (!at) return bad("The reading position is outside the book.");
    const text = (s: unknown) => typeof s === "string" && !!s.trim() && s.length <= 300;
    if (!card || !text(card.question) || !text(card.answer)) return bad("Send the question and its expected answer.");
    if (!Number.isInteger(card.line) || card.line < 1 || card.line > lineNo(book, at)) return bad("That question is about a line you haven't heard yet.");
    if (card.asker !== NARRATOR && !hasSpoken(book, card.asker, at)) return bad(`${nameOf(book, String(card.asker))} hasn't spoken yet at this point in the story.`);

    const ms: Record<string, number> = {};
    let said = String(form.get("answer") ?? "").trim();
    let heardLang: Lang | null = null;
    const audio = form.get("audio");
    if (audio instanceof Blob && audio.size > 0) {
      if (audio.size > MAX_AUDIO) return bad("Recording is too long. Keep answers under 30 seconds.");
      const names = book.cast.map((c) => c.name);
      const heard = await hear(audio, { names });
      ms.hear = heard.ms;
      said = heard.text;
      heardLang = heard.lang;
      if (heardNothing(said, names)) {
        return NextResponse.json({ error: "Didn't catch an answer in that recording. Say it in a few words, or type it.", step: "hearing" }, { status: 422 });
      }
    }
    if (!said) return bad("Answer by voice or text.");
    if (said.length > 500) return bad("Keep the answer under 500 characters.");

    // Reply in the language of the answer. One or two spoken words are too few to trust the ear on that.
    const lang = heardLang && said.split(/\s+/).length > 2 ? heardLang : await answerLanguage(said, p.asked);
    const t0 = Date.now();
    const { mark, reply } = await markAnswer({ book, at, card, said, lang }, p.tryAgain === true);
    ms.think = Date.now() - t0;
    if (reply === null) return NextResponse.json({ said, lang, mark, ms });

    const v = voiceFor(book, card.asker, lang, p.listen);
    if (!v) return NextResponse.json({ error: `${nameOf(book, card.asker)} has no voice yet.`, step: "voice" }, { status: 409 });
    const emotion = MOOD_OF[mark];
    const t = Date.now();
    const mp3 = await speak({ text: reply, voice: v.voice, lang, emotion, pitch: v.pitch });
    ms.voice = Date.now() - t;
    return NextResponse.json({ said, lang, mark, reply, emotion, voice: v.voice, audio: mp3.toString("base64"), ms });
  } catch (e) {
    return fail(e);
  }
}
