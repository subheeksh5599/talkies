import raw from "../public/sample/ma/book.json";
import type { Book } from "@/lib/types";

/** The real sample: page 43 of Mansarovar, part 1, as the pipeline directed it. */
export const sample = () => structuredClone(raw) as unknown as Book;

/** The sample with its page repeated, for rules that cross a page turn. */
export const twoPages = () => {
  const b = sample();
  b.pages.push({ ...structuredClone(b.pages[0]), id: "p2" });
  return b;
};
