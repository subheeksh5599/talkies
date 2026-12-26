import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { chatAny } from "@/lib/sarvam";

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
