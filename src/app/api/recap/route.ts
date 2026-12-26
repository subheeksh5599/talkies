import { NextResponse } from "next/server";
import { canRecap } from "@/lib/book";
import { recap } from "@/lib/recap";
import { fail } from "@/lib/http";
import { count } from "@/lib/limit";
import { LANGS, type Lang } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    count(req, "think");
    const b = (await req.json()) as { story: string; lang: Lang; title: string };
    if (!LANGS.some((l) => l.code === b.lang)) return NextResponse.json({ error: "Unknown language.", step: "input" }, { status: 400 });
    if (!b.story || !canRecap(b.story)) {
      return NextResponse.json({ error: "Not enough story yet for a recap.", step: "input" }, { status: 400 });
    }
    const text = await recap(b.story, b.lang, String(b.title || "").slice(0, 120));
    return NextResponse.json({ text });
  } catch (e) {
    return fail(e);
  }
}
