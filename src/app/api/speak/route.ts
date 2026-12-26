import { NextResponse } from "next/server";
import { speak } from "@/lib/voice";
import { fail } from "@/lib/http";
import { count } from "@/lib/limit";
import { EMOTIONS, LANGS, type Emotion, type Lang } from "@/lib/types";
import catalog from "@/lib/voices.json";

export const maxDuration = 30;

const KNOWN = new Set((catalog as { id: string }[]).map((v) => v.id));

export async function POST(req: Request) {
  try {
    count(req, "speak");
    const b = (await req.json()) as { text: string; voice: string; lang: Lang; emotion: Emotion; pitch?: number };
    const text = String(b.text ?? "").trim();
    if (!text) return NextResponse.json({ error: "Nothing to say.", step: "input" }, { status: 400 });
    if (!KNOWN.has(b.voice)) return NextResponse.json({ error: `Unknown voice ${b.voice}.`, step: "input" }, { status: 400 });
    if (!LANGS.some((l) => l.code === b.lang)) return NextResponse.json({ error: `Unknown language ${b.lang}.`, step: "input" }, { status: 400 });
    const emotion = EMOTIONS.includes(b.emotion) ? b.emotion : "calm";
    const audio = await speak({ text, voice: b.voice, lang: b.lang, emotion, pitch: Number(b.pitch) || 0 });
    return new Response(new Uint8Array(audio), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" },
    });
  } catch (e) {
    return fail(e);
  }
}
