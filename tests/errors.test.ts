import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { fail } from "@/lib/http";
import { SarvamError } from "@/lib/sarvam";

beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

test("a raw service reply never reaches the listener", async () => {
  const res = fail(new SarvamError(400, "hearing", '{"error":{"message":"Invalid file type"}}'));
  const body = await res.json();
  expect(res.status).toBe(400);
  expect(body.error).toBe("Sarvam couldn't finish this step (hearing). Try again.");
  expect(body.step).toBe("hearing");
});

test("a busy service says to wait", async () => {
  const body = await fail(new SarvamError(429, "voice", "gave up after retries: {}")).json();
  expect(body.error).toContain("Wait a moment");
});

test("our own messages are passed on unchanged", async () => {
  const body = await fail(new SarvamError(500, "config", "SARVAM_API_KEY is not set on the server")).json();
  expect(body.error).toBe("SARVAM_API_KEY is not set on the server");
});
