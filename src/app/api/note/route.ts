import { NextResponse } from "next/server";
import { dictate, tooShort } from "@/lib/dictate";
import { fail } from "@/lib/http";
import { bad, MAX_AUDIO } from "@/lib/input";
import { count } from "@/lib/limit";

export const maxDuration = 60;

/**
 * Turn a spoken thought into a written note.
 * multipart/form-data: `audio` (recording, up to 30 s) and `names` (JSON list of the characters met so far, optional).
 * Returns JSON: text (the finished note), heard (word for word), ms.
 */
export async function POST(req: Request) {
  try {
    count(req, "think");
    const form = await req.formData();
    const audio = form.get("audio");
    if (!(audio instanceof Blob) || !audio.size) return bad("Send a recording.");
    if (audio.size > MAX_AUDIO) return bad("Recording is too long. Keep notes under 30 seconds.");
    let names: unknown;
    try {
      names = JSON.parse(String(form.get("names") ?? "[]"));
    } catch {
      return bad("names must be JSON.");
    }
    if (!Array.isArray(names) || !names.every((n) => typeof n === "string" && n.length <= 100)) return bad("names must be a list of names.");
    const r = await dictate(audio, names);
    if (tooShort(r.text)) {
      return NextResponse.json({ error: "Didn't catch a thought in that recording. Say it in a sentence, or type it.", step: "dictating" }, { status: 422 });
    }
    return NextResponse.json(r);
  } catch (e) {
    return fail(e);
  }
}
