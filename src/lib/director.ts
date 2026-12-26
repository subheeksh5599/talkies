// The director: labels each piece of the page with a speaker and an emotion.
// Runs on a Sarvam Token Factory model with thinking off, so a full page comes back in a few seconds.

import { chatAny, parseJsonObject } from "./sarvam";
import { EMOTIONS, type CastMember, type Emotion, type Segment } from "./types";
import { speakable } from "./split";

export const DIRECTOR_MODEL = process.env.DIRECTOR_MODEL || "deepseekv4.1-flash-1017-interactive";
/** In order of use. The backups also labelled every speaker on the sample page correctly. */
export const DIRECTOR_MODELS = [...new Set([DIRECTOR_MODEL, "gemma4", "deepseekv4.1-flash-1214"])];

const SYSTEM = `You are the director of an audio drama made from a printed book page. The page has already been cut into numbered pieces. For every piece, say who performs it and with what emotion. You never rewrite the text.

Rules:
1. Each piece is performed by "narrator" or by one character speaking aloud.
2. Speech tags and descriptions ("करुणा ने पूछा", "बोली", "he said") are narrator.
3. Dialogue is marked by quotation marks OR by a dash after a speech verb (Hindi style: "करुणा ने पूछा—" then the words). The piece after such a tag is that character's line.
4. A spoken piece with no tag belongs to whoever logically speaks it; in a two-person conversation, speakers alternate.
5. A character's thoughts ("सोचा—", "मन में कहा", "दिल कह रहा था") are performed by that character with emotion "whisper".
6. Reuse an id from known_cast when the same person appears, even if the page calls them "the girl", "बालक", "उसने" or a nickname. List only people not in known_cast under "new_cast".
7. Ids are short lowercase Latin transliterations of the name ("karuna", "aditya"). An unnamed person gets a role id ("doctor", "old_woman").
8. Emotions: ${EMOTIONS.join(", ")}.

Return ONLY this JSON:
{"new_cast":[{"id":"...","name":"name as written on the page","gender":"male|female","age":"child|young|adult|old","traits":"3-6 words on how they sound"}],
 "labels":[[piece_number,"speaker id or narrator","emotion"], ...]}
Give exactly one label for every piece, in order.`;

type NewCast = Pick<CastMember, "id" | "name" | "gender" | "age" | "traits">;
type Reply = { new_cast?: NewCast[]; labels?: [number, string, string][] };

export type Direction = { newCast: NewCast[]; labels: { speaker: string; emotion: Emotion }[]; model: string };

function cleanId(id: string): string {
  return (id || "").toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "").slice(0, 32) || "someone";
}

export async function direct(pieces: string[], knownCast: CastMember[], previous: string): Promise<Direction> {
  const user = JSON.stringify({
    known_cast: knownCast.map((c) => ({ id: c.id, name: c.name, gender: c.gender, age: c.age })),
    previous_page_ending: previous.slice(-500),
    pieces: pieces.map((t, i) => [i + 1, t]),
  });
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { text, model } = await chatAny("director", DIRECTOR_MODELS, [
        { role: "system", content: SYSTEM },
        { role: "user", content: user },
      ], { reasoning: "none", maxTokens: 6000, temperature: attempt ? 0.4 : 0.1 });
      const reply = parseJsonObject<Reply>(text);
      const newCast: NewCast[] = (reply.new_cast ?? [])
        .filter((c) => c && c.id)
        .map((c) => ({
          id: cleanId(c.id),
          name: String(c.name || c.id).slice(0, 40),
          gender: (c.gender === "female" ? "female" : "male") as NewCast["gender"],
          age: (["child", "young", "adult", "old"] as const).includes(c.age) ? c.age : "adult",
          traits: String(c.traits || "").slice(0, 80),
        }))
        .filter((c) => c.id !== "narrator" && !knownCast.some((k) => k.id === c.id));
      const ids = new Set(["narrator", ...knownCast.map((c) => c.id), ...newCast.map((c) => c.id)]);
      const byNum = new Map<number, { speaker: string; emotion: Emotion }>();
      for (const row of reply.labels ?? []) {
        if (!Array.isArray(row) || row.length < 2) continue;
        const n = Number(row[0]);
        const sp = cleanId(String(row[1]));
        const em = String(row[2] ?? "calm") as Emotion;
        byNum.set(n, { speaker: ids.has(sp) ? sp : "narrator", emotion: EMOTIONS.includes(em) ? em : "calm" });
      }
      const missing = pieces.filter((_, i) => !byNum.has(i + 1)).length;
      if (missing > Math.max(2, pieces.length * 0.1)) throw new Error(`director left ${missing} pieces unlabelled`);
      // A piece the model skipped is read by the narrator: words are never dropped.
      const labels = pieces.map((_, i) => byNum.get(i + 1) ?? { speaker: "narrator", emotion: "calm" as Emotion });
      return { newCast, labels, model };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/** Merge neighbouring pieces with the same voice and mood into one spoken segment. */
export function toSegments(pieces: string[], labels: { speaker: string; emotion: Emotion }[]): Segment[] {
  const out: Segment[] = [];
  pieces.forEach((raw, i) => {
    const text = speakable(raw);
    if (!text) return;
    const { speaker, emotion } = labels[i];
    const prev = out[out.length - 1];
    if (prev && prev.speaker === speaker && prev.emotion === emotion && prev.text.length + text.length < 420) {
      prev.text += " " + text;
    } else {
      out.push({ speaker, emotion, text });
    }
  });
  return out;
}
