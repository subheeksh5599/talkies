import { expect, test } from "vitest";
import { paragraphsFromBlocks, speakable, splitPage } from "@/lib/split";
import { sample } from "./sample";

const letters = (s: string) => s.replace(/[^\p{L}\p{M}\p{N}]/gu, "");

test("a dash after a speech verb starts a new piece", () => {
  expect(splitPage(["करुणा ने पूछा-क्या तुमने मुझे पुकारा है?"])).toEqual(["करुणा ने पूछा", "क्या तुमने मुझे पुकारा है?"]);
});

test("a hyphen inside a word pair does not split it", () => {
  expect(splitPage(["वह मरते-मरते बचा।"])).toEqual(["वह मरते-मरते बचा।"]);
});

test("quoted speech becomes its own piece", () => {
  expect(splitPage(['She said "come home" and left.'])).toEqual(["She said", '"come home"', "and left."]);
});

test("no letter of the real page is lost or added by cutting it", () => {
  const text = sample().pages[0].text;
  expect(letters(splitPage([text]).join(""))).toBe(letters(text));
});

test("quote marks and stray dashes are not read aloud", () => {
  expect(speakable("—“करुणा !” ")).toBe("करुणा !");
});

test("running heads and page numbers are dropped, broken lines are joined", () => {
  const out = paragraphsFromBlocks([
    { layout_tag: "header", text: "मानसरोवर" },
    { layout_tag: "paragraph", text: "पहली\nपंक्ति" },
    { layout_tag: "page-number", text: "43" },
  ]);
  expect(out).toEqual(["पहली पंक्ति"]);
});

test("an apostrophe does not open or close a quotation", () => {
  expect(splitPage(["She didn't say that he wasn't there."])).toEqual(["She didn't say that he wasn't there."]);
  expect(splitPage(["‘I don’t know the way,’ said Alice."])).toEqual(["‘I don’t know the way,’", "said Alice."]);
});

test("a question inside a quotation stays with its speaker", () => {
  expect(splitPage(["“How are you? I am well,” said Mowgli. He sat."])).toEqual(["“How are you? I am well,”", "said Mowgli.", "He sat."]);
});
