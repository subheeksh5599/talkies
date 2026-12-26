import { NextResponse } from "next/server";
import { translateAll } from "@/lib/reader";
import { castVoices } from "@/lib/casting";
import { fail } from "@/lib/http";
import { count } from "@/lib/limit";
import { LANGS, type CastMember, type Lang } from "@/lib/types";

export const maxDuration = 60;

// Switch the listening language: Mayura translates every segment, Prism recasts every role
// from that language's voices.
export async function POST(req: Request) {
  try {
    count(req, "think");
    const b = (await req.json()) as { texts: string[]; from: Lang; to: Lang; cast: CastMember[]; opening: string };
    const ok = (l: string) => LANGS.some((x) => x.code === l);
    if (!ok(b.from) || !ok(b.to)) return NextResponse.json({ error: "Unknown language.", step: "input" }, { status: 400 });
    if (!Array.isArray(b.texts) || b.texts.length === 0 || b.texts.length > 200) {
      return NextResponse.json({ error: "Send 1 to 200 lines.", step: "input" }, { status: 400 });
    }
    const cast = Array.isArray(b.cast) ? b.cast : [];
    const needCast = cast.filter((c) => !c.voices?.[b.to]);
    const [texts, casting] = await Promise.all([
      b.from === b.to ? Promise.resolve(b.texts) : translateAll(b.texts, b.from, b.to),
      castVoices({
        lang: b.to,
        storyOpening: b.opening ?? "",
        existing: cast.filter((c) => c.voices?.[b.to]),
        newcomers: needCast.map((c) => ({ id: c.id, name: c.name, gender: c.gender, age: c.age, traits: c.traits })),
      }),
    ]);
    return NextResponse.json({ texts, narrator: casting.narrator, picks: casting.picks });
  } catch (e) {
    return fail(e);
  }
}
