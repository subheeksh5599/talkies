import { NextResponse } from "next/server";
import { SarvamError } from "./sarvam";

export function fail(e: unknown) {
  if (e instanceof SarvamError) {
    const status = e.status === 402 ? 402 : e.status >= 400 && e.status < 600 ? e.status : 502;
    const message = e.status === 402 ? "The Sarvam account is out of credits." : e.message;
    return NextResponse.json({ error: message, step: e.step }, { status });
  }
  const message = e instanceof Error ? e.message : String(e);
  return NextResponse.json({ error: message, step: "server" }, { status: 500 });
}
