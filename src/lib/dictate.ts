// The reader's own thoughts: Dictate turns a spoken aside into the sentence they meant to write.

import { sarvam } from "./sarvam";

const LONGEST = 1000; // names it takes in one call

export type Dictated = { text: string; heard: string; ms: number };

/** `names` are the people in the book so far, so they come out spelled the way the book spells them. */
export async function dictate(audio: Blob, names: string[]): Promise<Dictated> {
  const t = Date.now();
  const form = new FormData();
  const type = (audio.type || "audio/webm").split(";")[0].trim();
  form.append("file", new Blob([audio], { type }), `note.${type.split("/")[1]}`);
  form.append("language_code", "auto");
  form.append("mode", "transcribe"); // each language in its own script
  const words = [...new Set(names.map((n) => n.trim()).filter(Boolean))].slice(0, LONGEST);
  if (words.length) form.append("vocabulary", JSON.stringify(words.map((word) => ({ word }))));
  const r = await sarvam<{ text: string; transcript: string }>("dictating", "/v2/dictate", { body: form, timeoutMs: 45_000 });
  return { text: (r.text ?? "").trim(), heard: (r.transcript ?? "").trim(), ms: Date.now() - t };
}

/** Silence comes back as one stray word, so a single word is not taken as a note. */
export const tooShort = (text: string) => text.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length < 2;
