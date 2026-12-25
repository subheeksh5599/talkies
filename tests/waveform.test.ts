import { expect, test } from "vitest";
import { peaks } from "@/lib/waveform";

test("bars follow the loudness of the clip, loudest at 1", () => {
  expect(peaks([0.1, -0.2, 0.4, -0.1], 2)).toEqual([0.5, 1]);
});

test("silence stays flat", () => {
  expect(peaks([0, 0, 0, 0], 2)).toEqual([0, 0]);
});
