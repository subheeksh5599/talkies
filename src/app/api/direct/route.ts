import { NextResponse } from "next/server";
import { direct, toSegments } from "@/lib/director";
import { apart } from "@/lib/book";
import { castVoices } from "@/lib/casting";
import { splitPage } from "@/lib/split";
import { fail } from "@/lib/http";
import { count } from "@/lib/limit";
import { LANGS, type CastMember, type Lang } from "@/lib/types";

export const maxDuration = 60;

type Body = {
  paragraphs: string[];
  lang: Lang; // the book's language
  cast: CastMember[];
  narrator?: { voice: string; confidence: number; pitch: number };
  previous?: string;
  present?: string[]; // ids of the cast who may be on this page. Everyone, when left out
};

export async function POST(req: Request) {
  try {
    count(req, "think");
    const b = (await req.json()) as Body;
    if (!Array.isArray(b.paragraphs) || !b.paragraphs.join("").trim()) {
      return NextResponse.json({ error: "No page text to perform.", step: "input" }, { status: 400 });
    }
    if (!LANGS.some((l) => l.code === b.lang)) {
      return NextResponse.json({ error: `Unknown language ${b.lang}.`, step: "input" }, { status: 400 });
    }
    const cast = Array.isArray(b.cast) ? b.cast : [];
    const pieces = splitPage(b.paragraphs.map((p) => String(p).slice(0, 4000))).slice(0, 160);
    const t0 = Date.now();
    const { present } = b;
    const offered = Array.isArray(present) ? cast.filter((c) => present.includes(c.id)) : cast;
    const d = await direct(pieces, offered, b.previous ?? "");
    const tDirect = Date.now() - t0;
    const { newCast: newcomers, segments } = apart(d.newCast, toSegments(pieces, d.labels), cast.map((c) => c.id));

    const { narrator, picks } = await castVoices({
      lang: b.lang,
      storyOpening: b.paragraphs.join(" "),
      narrator: b.narrator,
      existing: cast,
      newcomers,
    });
    const newCast: CastMember[] = newcomers.map((c) => ({ ...c, voices: { [b.lang]: picks[c.id] } }));
    return NextResponse.json({
      segments,
      pieces: pieces.length,
      newCast,
      narrator,
      timings: { directMs: tDirect, castMs: Date.now() - t0 - tDirect },
      model: d.model,
    });
  } catch (e) {
    return fail(e);
  }
}
