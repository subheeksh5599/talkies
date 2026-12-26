import { afterEach, expect, test, vi } from "vitest";
import { answerLanguage } from "@/lib/reader";
import { langsByScript, scriptsIn } from "@/lib/script";
import { LANGS } from "@/lib/types";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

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

test("a short answer counts as the language it was asked in, unless its script says otherwise", async () => {
  vi.stubGlobal("fetch", () => { throw new Error("a short answer must not need the network"); });
  expect(await answerLanguage("TB", "hi-IN")).toBe("hi-IN");
  expect(await answerLanguage("तपेदिक", "mr-IN")).toBe("mr-IN");
  expect(await answerLanguage("தெரியாது", "hi-IN")).toBe("ta-IN");
  expect(await answerLanguage("पता नहीं", "ta-IN")).toBe("hi-IN");
});

test("a longer answer is identified, so typed Hindi in English letters is Hindi", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", async () => Response.json({ language_code: "hi-IN" }));
  expect(await answerLanguage("usko TB ho gaya hai", "en-IN")).toBe("hi-IN");
});
