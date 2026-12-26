import { NextResponse } from "next/server";
import { lineNo, type Pos } from "@/lib/book";
import { fail } from "@/lib/http";
import { count } from "@/lib/limit";
import { bad, isBook, isLang, positionIn } from "@/lib/input";
import { writeQuestions } from "@/lib/quiz";
import type { Book, Lang } from "@/lib/types";

export const maxDuration = 60;

/**
 * Questions about the story so far, asked by the people in it.
 * JSON: { book, at: {page, seg}, listen: Lang, had?: string[] }. `had` holds questions already asked.
 * Returns { questions: [{ asker, question, answer, line }], ms }. `line` counts from 1 across the book.
 */
export async function POST(req: Request) {
  try {
    count(req, "think");
    let p: { book: Book; at: Pos; listen: Lang; had?: unknown };
    try {
      p = await req.json();
    } catch {
      return bad("Send JSON.");
    }
    if (!isBook(p?.book)) return bad("Send the book.");
    if (!isLang(p.listen)) return bad("Unknown listening language.");
    const at = positionIn(p.book, p.at);
    if (!at) return bad("The reading position is outside the book.");
    const had = Array.isArray(p.had) ? p.had.filter((q): q is string => typeof q === "string").slice(-40).map((q) => q.slice(0, 300)) : [];
    const t = Date.now();
    const questions = await writeQuestions({ book: p.book, at, lang: p.listen, had });
    if (!questions.length) {
      return NextResponse.json({ error: `Nothing new to ask about the first ${lineNo(p.book, at)} lines. Listen a little further.`, step: "quiz" }, { status: 422 });
    }
    return NextResponse.json({ questions, ms: Date.now() - t });
  } catch (e) {
    return fail(e);
  }
}
