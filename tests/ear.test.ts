import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { hear, heardNothing } from "@/lib/ear";

let sent: FormData;
let heard = { transcript: "", language_code: "" };
beforeEach(() => {
  heard = { transcript: "क्या हुआ?", language_code: "hi-IN" };
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", async (_url: string, init: { body: FormData }) => {
    sent = init.body;
    return Response.json(heard);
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

test("silence and a lone name are not taken as speech", () => {
  const names = ["करुणा", "Old Woman"];
  for (const nothing of ["", " । ", "करुणा", "करुणा !", "Old Woman."]) expect(heardNothing(nothing, names)).toBe(true);
  expect(heardNothing("करुणा डर गई", names)).toBe(false);
});

test("a language that doesn't match the letters of the transcript is not believed", async () => {
  expect((await hear(new Blob(["x"]))).lang).toBe("hi-IN");
  heard = { transcript: "Aditya cleaned the plate.", language_code: "ml-IN" };
  expect((await hear(new Blob(["x"]))).lang).toBeNull();
});
