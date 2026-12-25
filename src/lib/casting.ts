// Casting: Sarvam Prism picks each character's voice from the Bulbul v4 Flash catalog,
// with a probability for every candidate. The highest-ranked voice nobody else uses wins.

import catalog from "./voices.json";
import { sarvam } from "./sarvam";
import type { CastMember, Lang } from "./types";

type Voice = { id: string; name: string; lang: string; gender: "male" | "female" | null; style: string; desc: string; f0: number | null; cast: boolean };
const VOICES = (catalog as Voice[]).filter((v) => v.cast && v.gender);

export type Pick = { voice: string; confidence: number; pitch: number };

type Choice = { choice: string; confidence: number; probabilities: Record<string, number> };

function pool(lang: Lang, gender: "male" | "female" | null): Voice[] {
  const own = VOICES.filter((v) => v.lang === lang && (!gender || v.gender === gender));
  // Small catalogs (Bengali, Malayalam, Gujarati) borrow Hindi and English personas, which Bulbul can
  // also run with the book's language code.
  if (own.length >= 2) return own;
  const borrow = VOICES.filter((v) => (v.lang === "hi-IN" || v.lang === "en-IN") && (!gender || v.gender === gender));
  return [...own, ...borrow];
}

function describe(v: Voice): string {
  return `${v.gender} voice: ${v.desc}`;
}

/** Ask Prism to rank candidate voices for every role in one call. */
async function rank(roles: { key: string; brief: string; candidates: Voice[] }[]): Promise<Record<string, Choice>> {
  const questions: Record<string, unknown> = {};
  for (const r of roles) {
    const criteria: Record<string, string> = {};
    for (const v of r.candidates.slice(0, 250)) criteria[v.id] = describe(v);
    questions[r.key] = {
      type: "choice",
      instructions: `You are casting an audio drama. Pick the voice that best fits this role. ${r.brief}`,
      criteria,
    };
  }
  const res = await sarvam<{ answers: Record<string, Choice> }>("casting", "/v2/systemone", {
    json: { model: "sarvam-prism", state: roles.map((r) => `${r.key}: ${r.brief}`).join("\n"), questions },
  });
  return res.answers;
}

function firstFree(probs: Record<string, number>, taken: Set<string>): { id: string; p: number } | null {
  const sorted = Object.entries(probs).sort((a, b) => b[1] - a[1]);
  for (const [id, p] of sorted) {
    const name = id.split("_")[0];
    if (!taken.has(name)) return { id, p };
  }
  return sorted[0] ? { id: sorted[0][0], p: sorted[0][1] } : null;
}

export async function castVoices(opts: {
  lang: Lang;
  storyOpening: string;
  narrator?: Pick;
  existing: CastMember[];
  newcomers: Omit<CastMember, "voices">[];
}): Promise<{ narrator: Pick; picks: Record<string, Pick> }> {
  const { lang } = opts;
  const taken = new Set<string>();
  if (opts.narrator) taken.add(opts.narrator.voice.split("_")[0]);
  for (const c of opts.existing) {
    const v = c.voices[lang]?.voice;
    if (v) taken.add(v.split("_")[0]);
  }

  const roles: { key: string; brief: string; candidates: Voice[] }[] = [];
  if (!opts.narrator) {
    roles.push({
      key: "narrator",
      brief: `The narrator who reads all the descriptive prose of this story, in ${lang}. Opening: ${opts.storyOpening.slice(0, 400)}`,
      candidates: pool(lang, null),
    });
  }
  for (const c of opts.newcomers) {
    const kids = c.age === "child";
    let candidates = pool(lang, c.gender);
    if (kids) {
      const childVoices = VOICES.filter((v) => v.style === "kids" && (v.lang === lang || v.lang === "hi-IN" || v.lang === "en-IN"));
      candidates = [...childVoices, ...candidates];
    }
    roles.push({
      key: c.id,
      brief: `Character "${c.name}": ${c.gender}, ${c.age}; sounds ${c.traits || "ordinary"}.`,
      candidates,
    });
  }
  const answers = roles.length ? await rank(roles) : {};

  let narrator = opts.narrator;
  if (!narrator) {
    const best = firstFree(answers.narrator?.probabilities ?? {}, taken);
    const fallback = pool(lang, null)[0];
    narrator = { voice: best?.id ?? fallback.id, confidence: best?.p ?? 0, pitch: 0 };
    taken.add(narrator.voice.split("_")[0]);
  }
  const picks: Record<string, Pick> = {};
  for (const c of opts.newcomers) {
    const a = answers[c.id];
    const best = firstFree(a?.probabilities ?? {}, taken);
    const fallback = pool(lang, c.gender)[0];
    const id = best?.id ?? fallback.id;
    const name = id.split("_")[0];
    // If the catalog ran out of distinct people, shift pitch so two roles never sound identical.
    const clash = taken.has(name);
    picks[c.id] = { voice: id, confidence: best?.p ?? 0, pitch: clash ? (c.gender === "female" ? 0.12 : -0.12) : 0 };
    taken.add(name);
  }
  return { narrator, picks };
}
