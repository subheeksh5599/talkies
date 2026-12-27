import { expect, test } from "vitest";
import { pagesOf, paragraphsOf, PAGE_CHARS } from "@/lib/pages";
import { sample } from "./sample";

const bare = (s: string) => s.replace(/\s+/g, "");

test("a book is cut into pages without losing or changing a letter", () => {
  const text = Array(12).fill(sample().pages[0].text).join(" ");
  const pages = pagesOf([{ paragraphs: [text, "छोटा।", "x".repeat(4000)] }]);
  expect(bare(pages.flatMap((p) => p.paragraphs).join(""))).toBe(bare(text + "छोटा।" + "x".repeat(4000)));
  expect(pages.length).toBeGreaterThan(5);
  for (const p of pages) expect(p.paragraphs.join("").length).toBeLessThanOrEqual(PAGE_CHARS * 1.15);
});

test("a long paragraph breaks after a sentence", () => {
  const pages = pagesOf([{ paragraphs: ["One two three. ".repeat(40)] }], 200);
  for (const p of pages) expect(p.paragraphs[0].endsWith(".")).toBe(true);
});

test("every chapter starts on its own page and names it", () => {
  expect(pagesOf([{ title: "I", paragraphs: ["a"] }, { title: "II", paragraphs: ["b"] }, { title: "empty", paragraphs: [" "] }]))
    .toEqual([{ chapter: "I", paragraphs: ["a"] }, { chapter: "II", paragraphs: ["b"] }]);
});

test("blank lines part paragraphs, and broken lines inside one are joined", () => {
  expect(paragraphsOf("one\r\ntwo\r\n\r\nthree")).toEqual(["one two", "three"]);
  expect(paragraphsOf("one\ntwo")).toEqual(["one", "two"]);
});
