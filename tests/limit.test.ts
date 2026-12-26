import { readdirSync, readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import { POST as speak } from "@/app/api/speak/route";
import { fail } from "@/lib/http";
import { count, LimitError } from "@/lib/limit";

const NOW = 1_800_000_000_000;
let visitors = 0;
/** A visitor nobody has counted yet. */
const someone = () => {
  const ip = `10.0.0.${++visitors}`;
  return () => new Request("http://test/", { method: "POST", headers: { "x-forwarded-for": `${ip}, 172.16.0.1` }, body: "{}" });
};
afterEach(() => vi.unstubAllEnvs());

test("a visitor is stopped after the limit and let in again when the ten minutes are over", () => {
  vi.stubEnv("LIMIT_THINK", "3");
  const req = someone();
  for (let i = 0; i < 3; i++) count(req(), "think", NOW);
  expect(() => count(req(), "think", NOW + 1000)).toThrow(LimitError);
  expect(() => count(req(), "think", NOW + 10 * 60_000)).not.toThrow();
});

test("one visitor's use does not count against another, or against another kind of use", () => {
  vi.stubEnv("LIMIT_THINK", "1");
  const [a, b] = [someone(), someone()];
  count(a(), "think", NOW);
  expect(() => count(b(), "think", NOW)).not.toThrow();
  expect(() => count(a(), "speak", NOW)).not.toThrow();
});

test("a busy evening stays under the limits: four pages, twenty questions, five rounds of Remember", () => {
  const req = someone();
  const use = (kind: "read" | "speak" | "think", n: number) => { for (let i = 0; i < n; i++) count(req(), kind, NOW); };
  use("read", 4);
  use("speak", 4 * 60 + 5 * 6 + 40); // long pages, spoken questions, auditions
  use("think", 4 * 2 + 20 + 5 * (1 + 3 * 2) + 5);
});

test("0 turns a limit off, and nonsense leaves the default in place", () => {
  vi.stubEnv("LIMIT_READ", "0");
  const req = someone();
  for (let i = 0; i < 50; i++) count(req(), "read", NOW);
  vi.stubEnv("LIMIT_READ", "lots");
  for (let i = 0; i < 20; i++) count(req(), "read", NOW);
  expect(() => count(req(), "read", NOW)).toThrow(LimitError);
});

test("the message is about the visitor's limit, not a busy service", async () => {
  const res = fail(new LimitError(150));
  const body = await res.json();
  expect(res.status).toBe(429);
  expect(res.headers.get("Retry-After")).toBe("150");
  expect(body).toEqual({ error: "You've reached the limit for this visit. Try again in 3 minutes. The sample page still plays.", step: "limit" });
});

test("a route over its limit answers 429 without calling anyone", async () => {
  vi.stubEnv("LIMIT_SPEAK", "1");
  const req = someone();
  expect((await speak(req())).status).toBe(400);
  expect((await speak(req())).status).toBe(429);
});

test("every route is counted", () => {
  for (const name of readdirSync("src/app/api")) expect(readFileSync(`src/app/api/${name}/route.ts`, "utf8"), name).toMatch(/try \{\n    count\(req, "/);
});
