// Hearing the reader: Saaras v4 turns a spoken question (up to 30 s) into text and names its language.

import { sarvam } from "./sarvam";
import { langsByScript } from "./script";
import type { Lang } from "./types";

export const STT_MODEL = "saaras:v4";

export type Heard = { text: string; lang: Lang | null; ms: number };

/** Transcribe a short recording. `names` biases recognition toward the book's character names. */
export async function hear(audio: Blob, opts: { names?: string[]; lang?: Lang } = {}): Promise<Heard> {
  const t = Date.now();
  const form = new FormData();
  // browsers record as "audio/webm;codecs=opus"; the service only accepts the bare type
  const type = (audio.type || "audio/webm").split(";")[0].trim();
  form.append("file", new Blob([audio], { type }), `question.${type.split("/")[1]}`);
  form.append("model", STT_MODEL);
  form.append("mode", "transcribe");
  form.append("language_code", opts.lang ?? "unknown");
  const keyterms = [...new Set((opts.names ?? []).map((n) => n.trim()).filter((n) => n && n.length <= 64))].slice(0, 50);
  if (keyterms.length) form.append("keyterms", JSON.stringify(keyterms));
  const res = await sarvam<{ transcript: string; language_code: string | null }>("hearing", "/speech-to-text", {
    body: form,
    timeoutMs: 45_000,
  });
  const text = (res.transcript ?? "").trim();
  // accented English can come back as English words labelled Malayalam: the letters settle it
  const lang = langsByScript(text).find((l) => l === res.language_code) ?? null;
  return { text, lang, ms: Date.now() - t };
}

/** Name biasing can make silence come back as a lone name. A lone name is neither a question nor an answer. */
export function heardNothing(text: string, names: string[]): boolean {
  const bare = (s: string) => s.replace(/[\s\p{P}]+/gu, "");
  return !bare(text) || names.some((n) => bare(n) === bare(text));
}
