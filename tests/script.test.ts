import { expect, test } from "vitest";
import { langsByScript, scriptsIn } from "@/lib/script";
import { LANGS } from "@/lib/types";

test("every language is recognised by the script it is written in", () => {
  for (const { code, native } of LANGS) expect(langsByScript(native)).toContain(code);
});

test("the script most of the text uses decides, and no letters means no language", () => {
  expect(langsByScript("आदित्य ने TB बताई")).toEqual(["hi-IN", "mr-IN"]);
  expect(langsByScript("42 !?")).toEqual([]);
});

test("a name left in another script is counted", () => {
  expect(scriptsIn("கருணாவிடம் சொன்னேன்")).toBe(1);
  expect(scriptsIn("கரुणाவிடம் சொன்னேன்")).toBe(2);
});
