import { expect, test } from "vitest";
import { toSegments } from "@/lib/director";
import type { Emotion } from "@/lib/types";

const label = (speaker: string, emotion: Emotion = "calm") => ({ speaker, emotion });

test("neighbouring pieces with the same voice and mood are spoken as one line", () => {
  expect(toSegments(["एक।", "दो।"], [label("narrator"), label("narrator")])).toEqual([{ speaker: "narrator", emotion: "calm", text: "एक। दो।" }]);
});

test("a change of speaker or mood starts a new line", () => {
  const out = toSegments(["एक।", "दो।", "तीन।"], [label("narrator"), label("karuna"), label("karuna", "sad")]);
  expect(out.map((s) => [s.speaker, s.emotion])).toEqual([["narrator", "calm"], ["karuna", "calm"], ["karuna", "sad"]]);
});

test("a line stays under 420 characters", () => {
  const out = toSegments(["अ".repeat(300), "ब".repeat(300)], [label("narrator"), label("narrator")]);
  expect(out).toHaveLength(2);
});
