import { NextResponse } from "next/server";
import { readPage, identifyLanguage } from "@/lib/reader";
import { fail } from "@/lib/http";
import { count } from "@/lib/limit";
import { LANGS, type Lang } from "@/lib/types";

export const maxDuration = 60;

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    count(req, "read");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof Blob) || file.size === 0) {
      return NextResponse.json({ error: "Attach a photo of a page.", step: "input" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "That photo is over 8 MB. Nothing was sent.", step: "input" }, { status: 413 });
    }
    const type = file.type || "image/jpeg";
    if (!/^image\/(jpeg|png|tiff)$|^application\/pdf$/.test(type)) {
      return NextResponse.json({ error: "Use a JPEG or PNG photo, or a one-page PDF. Nothing was sent.", step: "input" }, { status: 415 });
    }
    const hint = String(form.get("language") || "");
    const language = LANGS.some((l) => l.code === hint) ? (hint as Lang) : undefined;
    const ext = type === "application/pdf" ? "pdf" : type.split("/")[1].replace("jpeg", "jpg");
    const paragraphs = await readPage(file, `page.${ext}`, language);
    if (!paragraphs.length) {
      return NextResponse.json({ error: "No text found on that photo. Try a closer, flatter shot.", step: "read" }, { status: 422 });
    }
    const lang = language ?? (await identifyLanguage(paragraphs.join(" ")));
    return NextResponse.json({ paragraphs, lang });
  } catch (e) {
    return fail(e);
  }
}
