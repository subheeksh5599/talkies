import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { hear } from "@/lib/ear";

let sent: FormData;
beforeEach(() => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", async (_url: string, init: { body: FormData }) => {
    sent = init.body;
    return Response.json({ transcript: "क्या हुआ?", language_code: "hi-IN" });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test.each([
  ["audio/webm;codecs=opus", "audio/webm"],
  ["audio/mp4; codecs=mp4a.40.2", "audio/mp4"],
  ["", "audio/webm"],
])("a recording typed %j is sent as %s", async (from, to) => {
  await hear(new Blob(["x"], { type: from }));
  expect((sent.get("file") as File).type).toBe(to);
});

test("the transcript comes back as the question", async () => {
  expect((await hear(new Blob(["x"]))).text).toBe("क्या हुआ?");
});
