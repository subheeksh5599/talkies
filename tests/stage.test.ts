import { expect, test } from "vitest";
import { startsNewBook } from "@/lib/stage";
import { sample } from "./sample";

test("a visitor's photo starts a new book when only the sample is open, changed or not", () => {
  expect(startsNewBook(null)).toBe(true);
  expect(startsNewBook(sample())).toBe(true);
  expect(startsNewBook({ ...sample(), touched: true })).toBe(true);
  expect(startsNewBook({ ...sample(), id: "mine" })).toBe(false);
});
