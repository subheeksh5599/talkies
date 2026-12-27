import { expect, test } from "vitest";
import { openFiles, pageAt, pasted, startAt, type Content } from "@/lib/content";
import { chaptersIn, leaf, parent } from "@/lib/find";

const file = (name: string, type: string, body = "x") => new File([body], name, { type });

test("photos are performed in the order of their numbers", async () => {
  const d = await openFiles([file("p10.jpg", "image/jpeg"), file("p2.jpg", "image/jpeg"), file("p1.jpg", "image/jpeg")]);
  expect(d.content.kind === "photos" && d.content.files.map((f) => (f as File).name)).toEqual(["p1.jpg", "p2.jpg", "p10.jpg"]);
  expect(d.total).toBe(3);
});

test("a text file keeps its name, and its language comes from its letters", async () => {
  expect(await openFiles([file("my_story.txt", "text/plain", "ஒரு ஊரில் ஒரு ராஜா.")])).toMatchObject({ title: "my story", lang: "ta-IN", total: 1 });
});

test("files that aren't books are turned away in plain words", async () => {
  await expect(openFiles([file("a.zip", "application/zip")])).rejects.toThrow("PDF, EPUB and text files");
  await expect(openFiles([file("a.txt", "text/plain"), file("b.txt", "text/plain")])).rejects.toThrow("one book file at a time");
  await expect(openFiles([file("a.txt", "text/plain", " \n ")])).rejects.toThrow("no text");
});

test("pages come one after another, and then the book ends", async () => {
  const { content, next } = startAt(pasted("One.\n\n" + "Two words. ".repeat(300)), 1);
  expect((await pageAt(content, next)).page?.paragraphs?.join(" ")).toContain("Two words.");
  expect((await pageAt(content, 99)).page).toBeNull();
});

test("starting at a chapter drops the ones before it, and nothing is fetched yet", () => {
  const content: Content = { kind: "text", pages: [], more: { lang: "ta-IN", titles: ["B/1", "B/2", "B/3"] } };
  expect(startAt({ title: "B", lang: "ta-IN", content }, 1)).toEqual({ content: { ...content, more: { lang: "ta-IN", titles: ["B/2", "B/3"] } }, next: 0 });
});

test("a book's chapters are the pages under it, once each, without the headings of its volumes", () => {
  expect(chaptersIn("B", ["Other/1", "B/I", "B/I/1", "B/I/2", "B/I/1", "B/End", "B"])).toEqual(["B/I/1", "B/I/2", "B/End"]);
  expect([leaf("B/I/1"), parent("B/I/1")]).toEqual(["1", "B, I"]);
});
