// "Previously on…": Sarvam 105B writes a short recap of the story so far, in the listener's language.

import { chatAny } from "./sarvam";
import { LANGS, type Lang } from "./types";

/** In order: the second writes the recap when the first is down. */
export const RECAP_MODELS = ["sarvam-105b", "gemma4"];

export async function recap(storySoFar: string, lang: Lang, title: string): Promise<string> {
  const language = LANGS.find((l) => l.code === lang)?.name ?? "Hindi";
  const { text } = await chatAny("recap", RECAP_MODELS, [
    {
      role: "system",
      content:
        `You are the narrator of an audio drama. Write the "previously on" line that plays before the next episode: ` +
        `2 or 3 short spoken sentences in ${language}, in its own script, that remind the listener who the people are and where the story stopped. ` +
        `Use only events in the text. No headings, no quotes, no lists. Start with the ${language} for "Last time".`,
    },
    { role: "user", content: `Book: ${title}\n\nStory so far:\n${storySoFar.slice(-6000)}` },
  ], { reasoning: "low", maxTokens: 6000, temperature: 0.4 });
  return text.replace(/\s+/g, " ").trim();
}
