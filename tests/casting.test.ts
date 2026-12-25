import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { castVoices } from "@/lib/casting";
import type { CastMember } from "@/lib/types";

type Question = { criteria: Record<string, string> };
let asked: Record<string, Question> = {};

/** Stands in for the ranking service: every role gets the same favourite order, so roles compete for one voice. */
beforeEach(() => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    asked = JSON.parse(init.body).questions;
    const answers = Object.fromEntries(
      Object.entries(asked).map(([key, q]) => {
        const ids = Object.keys(q.criteria).sort();
        return [key, { choice: ids[0], confidence: 0.5, probabilities: Object.fromEntries(ids.map((id, i) => [id, 1 / (i + 2)])) }];
      }),
    );
    return Response.json({ answers });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const role = (id: string, gender: "male" | "female", age: CastMember["age"] = "adult") => ({ id, name: id, gender, age, traits: "" });
const person = (voice: string) => voice.split("_")[0];

test("two roles that want the same voice get different ones", async () => {
  const { narrator, picks } = await castVoices({ lang: "hi-IN", storyOpening: "", existing: [], newcomers: [role("a", "female"), role("b", "female"), role("c", "male")] });
  const people = [narrator.voice, ...Object.values(picks).map((p) => p.voice)].map(person);
  expect(new Set(people).size).toBe(4);
});

test("a voice already used on an earlier page is not given to a newcomer", async () => {
  const first = await castVoices({ lang: "hi-IN", storyOpening: "", existing: [], newcomers: [role("a", "female")] });
  const a: CastMember = { ...role("a", "female"), voices: { "hi-IN": first.picks.a } };
  const second = await castVoices({ lang: "hi-IN", storyOpening: "", narrator: first.narrator, existing: [a], newcomers: [role("b", "female")] });
  expect(person(second.picks.b.voice)).not.toBe(person(first.picks.a.voice));
  expect(second.narrator).toEqual(first.narrator);
});

test("one request casts every role", async () => {
  await castVoices({ lang: "hi-IN", storyOpening: "", existing: [], newcomers: [role("a", "female"), role("b", "male")] });
  expect(Object.keys(asked).sort()).toEqual(["a", "b", "narrator"]);
});

test("a language with too few voices borrows Hindi and English ones", async () => {
  await castVoices({ lang: "gu-IN", storyOpening: "", existing: [], newcomers: [role("a", "male")] });
  expect(Object.keys(asked.a.criteria).some((id) => id.includes("_hi_"))).toBe(true);
});
