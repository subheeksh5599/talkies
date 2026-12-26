// Which languages a piece of text can be in, going by the letters it is written with.

import type { Lang } from "./types";

const SCRIPTS: [RegExp, Lang[]][] = [
  [/\p{Script=Latin}/gu, ["en-IN"]],
  [/\p{Script=Devanagari}/gu, ["hi-IN", "mr-IN"]],
  [/\p{Script=Bengali}/gu, ["bn-IN"]],
  [/\p{Script=Tamil}/gu, ["ta-IN"]],
  [/\p{Script=Telugu}/gu, ["te-IN"]],
  [/\p{Script=Kannada}/gu, ["kn-IN"]],
  [/\p{Script=Malayalam}/gu, ["ml-IN"]],
  [/\p{Script=Gujarati}/gu, ["gu-IN"]],
  [/\p{Script=Gurmukhi}/gu, ["pa-IN"]],
  [/\p{Script=Oriya}/gu, ["od-IN"]],
];

/** The languages that share the script most of the text is written in. Empty when it has no letters. */
export function langsByScript(text: string): Lang[] {
  const [most] = SCRIPTS.map(([re, langs]) => ({ langs, n: text.match(re)?.length ?? 0 })).sort((a, b) => b.n - a.n);
  return most.n ? most.langs : [];
}

export const scriptsIn = (text: string) => SCRIPTS.filter(([re]) => text.match(re)).length;
