import { NextResponse } from "next/server";
import { LimitError } from "./limit";
import { SarvamError } from "./sarvam";

export function fail(e: unknown) {
  if (e instanceof LimitError) {
    return NextResponse.json({ error: e.message, step: "limit" }, { status: 429, headers: { "Retry-After": String(e.retryAfter) } });
  }
  if (e instanceof SarvamError) {
    const status = e.status === 402 ? 402 : e.status >= 400 && e.status < 600 ? e.status : 502;
    // our own messages read fine; the service's raw JSON does not
    const raw = e.message.trimStart().startsWith("{") || e.message.startsWith("gave up");
    if (raw) console.error(`[${e.step}] ${e.status} ${e.message}`);
    const message =
      e.status === 402 ? "The Sarvam account is out of credits."
      : status === 429 ? "The speech service is busy. Wait a moment and try again."
      : raw ? `Sarvam couldn't finish this step (${e.step}). Try again.`
      : e.message;
    return NextResponse.json({ error: message, step: e.step }, { status });
  }
  const message = e instanceof Error ? e.message : String(e);
  return NextResponse.json({ error: message, step: "server" }, { status: 500 });
}
