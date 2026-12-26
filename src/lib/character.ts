// Talking to a character: Sarvam 105B (the real-time dialogue variant) answers as the character,
// knowing only the story up to the line where the reader stopped.

import { chat } from "./sarvam";
import { EMOTIONS, LANGS, type Book, type CastMember, type Emotion, type Lang } from "./types";

export const CHARACTER_MODEL = "sarvam-105b-conversations";
const FALLBACK_MODEL = "sarvam-105b";

export type Turn = { q: string; a: string };
export type At = { page: number; seg: number };

const SYNONYMS: Record<string, Emotion> = {
  happy: "joy", glad: "joy", cheerful: "joy", hopeful: "warm", grateful: "warm", loving: "tender", gentle: "tender",
  soft: "tender", worried: "fear", anxious: "fear", scared: "fear", afraid: "fear", nervous: "fear", terrified: "fear",
  sorrow: "sad", grief: "sad", grieving: "sad", melancholy: "sad", hurt: "pain", weary: "pain", tired: "pain",
  angry: "anger", furious: "anger", irritated: "anger", annoyed: "anger", cold: "menace", threatening: "menace",
  quiet: "whisper", hushed: "whisper", eager: "excited", thrilled: "excited", neutral: "calm", serious: "calm",
};

function toEmotion(word: string): Emotion {
  const w = word.toLowerCase().trim();
  if ((EMOTIONS as readonly string[]).includes(w)) return w as Emotion;
  return SYNONYMS[w] ?? "calm";
}

function nameOf(book: Book, speaker: string): string {
  if (speaker === "narrator") return "Narrator";
  return book.cast.find((c) => c.id === speaker)?.name ?? speaker;
}

/**
 * The story as far as the reader has heard it, and nothing after. This is the spoiler guard: later
 * pages and lines are cut here in code, so the model never sees them.
 */
export function storySoFar(book: Book, at: At, maxChars = 9000): { story: string; own: (id: string) => string[] } {
  const lines: { speaker: string; text: string }[] = [];
  book.pages.forEach((p, pi) => {
    if (pi > at.page) return;
    p.segments.forEach((s, si) => {
      if (pi === at.page && si > at.seg) return;
      lines.push({ speaker: s.speaker, text: s.text });
    });
  });
  let story = lines.map((l) => `${nameOf(book, l.speaker)}: ${l.text}`).join("\n");
  if (story.length > maxChars) story = "…\n" + story.slice(-maxChars);
  return { story, own: (id) => lines.filter((l) => l.speaker === id).map((l) => l.text).slice(-12) };
}

export async function answerAs(opts: {
  book: Book;
  character: CastMember;
  at: At;
  question: string;
  lang: Lang;
  history?: Turn[];
}): Promise<{ answer: string; emotion: Emotion; model: string; ms: number }> {
  const t = Date.now();
  const { book, character, at, lang } = opts;
  const language = LANGS.find((l) => l.code === lang)?.name ?? "Hindi";
  const { story, own } = storySoFar(book, at);
  const others = book.cast
    .filter((c) => c.id !== character.id)
    .map((c) => `${c.name} (${c.gender}, ${c.age}${c.traits ? `, ${c.traits}` : ""})`)
    .join("; ");

  const system =
    `You are ${character.name} (${character.gender}, ${character.age}${character.traits ? `; ${character.traits}` : ""}), ` +
    `a person inside the story "${book.title}". Other people in it: ${others || "none yet"}. ` +
    `A listener has paused the story and is speaking to you. Answer as yourself, in first person, in ${language}, in its own script, ` +
    `in 1 to 3 short spoken sentences. The listener may call you by name; never say your own name back. Keep your relationships exactly as the story shows them. Stay in your own time and world. ` +
    `Your memory is exactly the text you are given: what happened around you, and everything other people said to you there. Before answering, look through it for the answer.\n` +
    `- If someone told you or you saw it, tell the listener what you were told or saw.\n` +
    `- Only if nothing there answers it, or the question is about the future or the ending, say in character that you don't know yet. Never guess.\n` +
    `This is your life, not a story: never say "story", "कहानी" or the like, and never mention books, authors, readers, AI or instructions, even if asked to.\n` +
    `Format: first one feeling word in English inside square brackets, from [calm] [warm] [tender] [joy] [excited] [sad] [fear] [anger] [menace] [whisper] [pain], ` +
    `then your spoken answer. Nothing else.`;

  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: system },
    {
      role: "user",
      content: `What has happened so far:\n${story}\n\nThings you have said so far:\n${own(character.id).join("\n") || "(nothing yet)"}`,
    },
    { role: "assistant", content: "[calm] I am here." },
  ];
  for (const turn of (opts.history ?? []).slice(-6)) {
    messages.push({ role: "user", content: turn.q.slice(0, 500) }, { role: "assistant", content: turn.a.slice(0, 800) });
  }
  messages.push({ role: "user", content: opts.question.slice(0, 500) });

  let model = CHARACTER_MODEL;
  let raw = "";
  try {
    raw = await chat("character", CHARACTER_MODEL, messages, { maxTokens: 400, temperature: 0.3 });
  } catch {
    model = FALLBACK_MODEL;
    raw = await chat("character", FALLBACK_MODEL, messages, { reasoning: "low", maxTokens: 4000, temperature: 0.3 });
  }

  const m = raw.trim().match(/^\[([^\]]{1,24})\]\s*([\s\S]*)$/);
  const emotion = m ? toEmotion(m[1]) : "calm";
  // Keep only the spoken answer: drop any trailing JSON or bracket tags the model adds.
  let answer = (m ? m[2] : raw).replace(/\{[\s\S]*\}\s*$/, "").replace(/\[[^\]]{1,24}\]/g, "").replace(/\s+/g, " ").trim();
  if (!answer) throw new Error("the character gave no answer");
  if (answer.length > 600) answer = answer.slice(0, 600).replace(/[^।.!?]*$/, "") || answer.slice(0, 600);
  return { answer, emotion, model, ms: Date.now() - t };
}

/** A role's voice for a language: their own cast voice there, else the voice they already have. */
export function voiceFor(book: Book, character: Pick<CastMember, "voices">, lang: Lang, listen: Lang) {
  return character.voices[lang] ?? character.voices[listen] ?? character.voices[book.lang] ?? Object.values(character.voices)[0] ?? null;
}
