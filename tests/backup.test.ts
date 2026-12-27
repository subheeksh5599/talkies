import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { markAnswer, QUIZ_MODELS, REPLY_MODELS } from "@/lib/quiz";
import { recap, RECAP_MODELS } from "@/lib/recap";
import { chatAny } from "@/lib/sarvam";
import { sample } from "./sample";

let asked: string[] = [];
let answer: Record<string, () => Response> = {};
const ok = () => Response.json({ choices: [{ message: { content: "yes" }, finish_reason: "stop" }] });
const down = (status: number) => () => new Response("{}", { status });

beforeEach(() => {
  asked = [];
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    const { model } = JSON.parse(init.body);
    asked.push(model);
    return answer[model]();
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const ask = () => chatAny("director", ["first", "second", "third"], [{ role: "user", content: "?" }]);

test("the first model is the only one asked while it works", async () => {
  answer = { first: ok };
  expect(await ask()).toEqual({ text: "yes", model: "first" });
  expect(asked).toEqual(["first"]);
});

test.each([429, 503])("a model answering %i is passed over at once", async (status) => {
  answer = { first: down(status), second: ok };
  expect((await ask()).model).toBe("second");
  expect(asked).toEqual(["first", "second"]);
});

test("running out of credits is reported, not tried on every model", async () => {
  answer = { first: down(402), second: ok };
  await expect(ask()).rejects.toMatchObject({ status: 402 });
  expect(asked).toEqual(["first"]);
});

test("a recap is still written when its first model is down", async () => {
  answer = { [RECAP_MODELS[0]]: down(503), [RECAP_MODELS[1]]: ok };
  expect(await recap("story", "en-IN", "book")).toBe("yes");
  expect(asked).toEqual(RECAP_MODELS);
});

test("a character still replies to an answer when their first model is down", async () => {
  const mark = () => Response.json({ choices: [{ message: { content: '{"mark":"right"}' }, finish_reason: "stop" }] });
  let calls = 0;
  answer = { [QUIZ_MODELS[0]]: mark, [REPLY_MODELS[0]]: down(503), [REPLY_MODELS[1]]: () => (calls++, ok()) };
  const card = { asker: "karuna", question: "q", answer: "a", line: 5 };
  expect(await markAnswer({ book: sample(), at: { page: 0, seg: 31 }, card, said: "a", lang: "en-IN" })).toEqual({ mark: "right", reply: "yes" });
  expect(calls).toBe(1);
});
