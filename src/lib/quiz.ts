// Remembering the book: a Token Factory model writes questions about what has been heard, for the
// people in the story to ask, and marks the answers on meaning. Sarvam 105B then replies as them.

import { hasSpoken, langName, lineNo, nameOf, NARRATOR, type Pos } from "./book";
import type { Mark } from "./recall";
import { DIRECTOR_MODELS } from "./director";
import { chatAny, parseJsonObject, SarvamError } from "./sarvam";
import { langsByScript, scriptsIn } from "./script";
import type { Book, Emotion, Lang } from "./types";

// Sarvam 105B spent its whole reply thinking on this one; the director's model answers in about a second.
export const QUIZ_MODELS = DIRECTOR_MODELS;
/** In order: the second speaks for the character when the first is down. */
export const REPLY_MODELS = ["sarvam-105b-conversations", "gemma4"];

export type Line = { n: number; speaker: string; text: string };
export type Question = { asker: string; question: string; answer: string; line: number };

/**
 * The lines heard so far, numbered across the whole book, and nothing after. Everything the model is
 * shown is taken from here, so a later line has no way in.
 */
export function heardLines(book: Book, at: Pos): Line[] {
  const all = book.pages.flatMap((p, page) => p.segments.map((s, seg) => ({ n: lineNo(book, { page, seg }), speaker: s.speaker, text: s.text })));
  return all.slice(0, lineNo(book, at));
}

/** The newest lines that fit, whole. */
function recent(lines: Line[], maxChars = 9000): Line[] {
  let left = maxChars;
  const from = lines.findLastIndex((l) => (left -= l.text.length + 20) < 0);
  return lines.slice(from + 1);
}

const script = (book: Book, lines: Line[]) => lines.map((l) => `${l.n}. ${nameOf(book, l.speaker)}: ${l.text}`).join("\n");
const bare = (s: string) => s.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");

/** A reply that isn't the JSON asked for has a message only a programmer could use. */
const readable = (e: unknown, step: string, message: string) => (e instanceof SarvamError ? e : new SarvamError(502, step, message));

type Draft = { asker?: unknown; quote?: unknown; line?: unknown; question?: unknown; answer?: unknown };

/** What the model wrote, checked against the book. Anything that fails a check is dropped. */
export function keep(book: Book, at: Pos, lang: Lang, drafts: Draft[], had: string[] = []): Question[] {
  const lines = heardLines(book, at);
  const seen = new Set(had.map(bare));
  const out: Question[] = [];
  for (const d of drafts) {
    const asker = clean(d?.asker);
    const question = clean(d?.question);
    const answer = clean(d?.answer);
    const quote = bare(clean(d?.quote));
    if (!question || !answer || question.length > 300 || answer.length > 300) continue;
    // asked for Tamil about a Hindi page, the model sometimes stays in Hindi
    if (![question, answer].every((t) => langsByScript(t).includes(lang))) continue;
    if (asker !== NARRATOR && !hasSpoken(book, asker, at)) continue;
    if (!lines.some((l) => l.n === d.line)) continue;
    // the quoted words decide which line it is, because the model can miscount
    const holds = (l: Line) => quote.length >= 6 && bare(l.text).includes(quote);
    const line = lines.find((l) => l.n === d.line && holds(l)) ?? lines.find(holds);
    if (!line) continue;
    if (bare(question).includes(bare(answer)) || seen.has(bare(question))) continue;
    seen.add(bare(question));
    out.push({ asker, question, answer, line: line.n });
  }
  return out;
}

export async function writeQuestions(opts: { book: Book; at: Pos; lang: Lang; had?: string[]; count?: number }): Promise<Question[]> {
  const { book, at, lang, had = [], count = 3 } = opts;
  const language = langName(lang);
  const askers = [NARRATOR, ...book.cast.filter((c) => hasSpoken(book, c.id, at)).map((c) => c.id)];
  const who = askers.map((id) => {
    const c = book.cast.find((x) => x.id === id);
    return c ? `"${id}" is ${c.name} (${c.gender}, ${c.age})` : `"${id}" tells the story and belongs to nobody in it`;
  });
  const system =
    `A listener is part way through an audio drama and wants to remember it. Write ${count} questions that the people in it will ask the listener out loud.\n\n` +
    `Good questions are about what happened and why: what someone did, wanted, feared, hid, promised or decided. ` +
    `A friend who heard the same scene should be able to answer in one sentence without seeing the text. ` +
    `Spread them over the scene, each about a different event.\n\n` +
    `Who can ask: ${who.join("; ")}. Use different askers. They speak to the listener, who is not in the story, and never to each other. ` +
    `A person asks as themselves, in first person ("What did I..."), only about things they said, did or were told, and calls everyone else by name, never "he", "she" or "you". ` +
    `The narrator uses names only.\n\n` +
    `For each question:\n` +
    `- "line": the number of the one line that holds the answer.\n` +
    `- "quote": 3 to 8 words copied exactly from that line, in the language of the text.\n` +
    `- "asker": one of ${askers.map((a) => `"${a}"`).join(", ")}.\n` +
    `- "question": one short spoken question in ${language}, in its own script. It must not contain or hint at the answer, and yes or no must not answer it.\n` +
    `- "answer": what a listener should say, one short full sentence in ${language}, in its own script, with every person by name, never "I" or "you".\n\n` +
    `Never ask about wording, spelling, line numbers or how something was said. Use only what is in the lines.\n` +
    `Return only JSON: {"questions":[{"line":0,"quote":"","asker":"","question":"","answer":""}]}`;
  const user =
    `The scene so far:\n${script(book, recent(heardLines(book, at)))}` +
    (had.length ? `\n\nAlready asked, so ask about something else:\n${had.slice(-20).map((q) => `- ${q}`).join("\n")}` : "") +
    `\n\nWrite every "question" and "answer" in ${language}, even though the scene may be in another language.`;

  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { text: raw } = await chatAny("quiz", QUIZ_MODELS, [{ role: "system", content: system }, { role: "user", content: user }], { reasoning: "none", maxTokens: 2000, temperature: 0.4 });
      const kept = keep(book, at, lang, parseJsonObject<{ questions?: Draft[] }>(raw).questions ?? [], had);
      if (kept.length) return kept.slice(0, count);
      last = undefined;
    } catch (e) {
      last = e;
    }
  }
  if (last) throw readable(last, "quiz", "The questions came back garbled. Try again.");
  return [];
}

export const MOOD_OF: Record<Mark, Emotion> = { right: "warm", partly: "calm", missed: "tender" };

type Answer = { book: Book; at: Pos; card: Question; said: string; lang: Lang };

/** The lines around the source, never past the stopping point. */
const near = (book: Book, at: Pos, line: number) => script(book, heardLines(book, at).filter((l) => Math.abs(l.n - line) <= 8));

/**
 * Judged by nobody in particular: asked as a character, the model wants to add things and marks "TB"
 * down for being short.
 */
async function judge({ book, at, card, said }: Answer): Promise<Mark> {
  const system =
    `Someone listened to a scene and is asked one question about it. Decide whether their answer shows they remember. ` +
    `Compare meaning, not wording: the answer can be in another language, in other words, in one or two words, or misspelled by a speech recogniser.\n` +
    `- right: it gives the main thing in the true answer. One word is enough when that word is the main thing. Missing details do not matter, nor does leaving out what the question already says, such as who told whom.\n` +
    `- partly: it is true in the scene, but vague ("he went away" when the truth is "he went to Kashi"), or a different fact from the main thing in the true answer.\n` +
    `- missed: it says something that did not happen, or they don't know, or it does not answer the question.\n` +
    `Return only JSON: {"they_said":"their answer in plain English","compare":"what of it is true in the scene, and what main thing is absent, in under 15 words","mark":"right|partly|missed"}`;
  const asker = nameOf(book, card.asker);
  const user =
    `The scene:\n${near(book, at, card.line)}\n\n${asker} asked them: ${card.question}\nTrue answer: ${card.answer}\nThey answered: ${JSON.stringify(said)}` +
    (card.asker === NARRATOR ? "" : `\n(They are talking to ${asker}, so "you" in their answer is ${asker}.)`);
  for (const temperature of [0, 0.3]) {
    const { text: raw } = await chatAny("marking", QUIZ_MODELS, [{ role: "system", content: system }, { role: "user", content: user }], { reasoning: "none", maxTokens: 300, temperature });
    // it restates and compares before it decides: asked for the bare word, it took vague Tamil answers for wrong ones
    const mark = raw.match(/"mark"\s*:\s*"(right|partly|missed)"/i)?.[1].toLowerCase();
    if (mark) return mark as Mark;
  }
  throw new SarvamError(502, "marking", "That answer could not be marked. Try again.");
}

const DO: Record<Mark, string> = {
  right: "The listener got it right. Agree warmly and say the true answer back to them.",
  partly: 'They remembered a little. Tell them "you" said that much, using only words they really said, then add the main thing from the true answer.',
  missed: "The listener got it wrong or forgot. Remind them kindly what really happened. Say only the true answer, and don't comment on their memory.",
};

/**
 * Shown the true answer and not the scene: with more to draw on, the reply wanders off and embroiders.
 * A wrong answer isn't shown either, or now and then it is repeated back as if it had happened.
 */
async function reply({ book, card, said, lang }: Answer, mark: Mark): Promise<string> {
  const language = langName(lang);
  const c = book.cast.find((x) => x.id === card.asker);
  const system =
    `${c ? `You are ${c.name} (${c.gender}, ${c.age}), a person in a story.` : "You are the narrator of a story."} ` +
    `You asked a listener a question about it and they answered. You are speaking to the listener, face to face. They were not there and are none of the people in it.\n` +
    `${DO[mark]} Add no other facts.\n` +
    (c ? `"${c.name}" in the true answer is you: say "I" and "me", never your own name. ` : `Call the people in the story by name. `) +
    `Speak 1 or 2 short sentences in ${language}. Write everything in its own script, names too. ` +
    `Never mention marks, lines, texts or tests. Return only what you say, without quotation marks.`;
  const user = `You asked: ${card.question}\nTrue answer: ${card.answer}` + (mark === "partly" ? `\nThe listener said: ${said}` : "");
  let text = "";
  for (const temperature of [0.2, 0.6]) {
    const said = await chatAny("marking", REPLY_MODELS, [{ role: "system", content: system }, { role: "user", content: user }], { maxTokens: 300, temperature });
    text = clean(said.text).replace(/["“”]/g, "");
    // a name left in the book's script inside a Tamil sentence is read out as noise, and nobody says their own name
    if (text && scriptsIn(text) === 1 && langsByScript(text).includes(lang) && !(c && text.includes(c.name))) break;
  }
  // two sentences are enough; past that the model repeats itself
  return (text.match(/[^।.!?]+[।.!?]*/g) ?? [text]).slice(0, 2).join("").trim().slice(0, 600);
}

/** With another try to come, a miss gets no reply: the reply would give the answer away. */
export async function markAnswer(a: Answer, tryAgain = false): Promise<{ mark: Mark; reply: string | null }> {
  const mark = await judge(a);
  return { mark, reply: mark === "missed" && tryAgain ? null : await reply(a, mark) };
}
