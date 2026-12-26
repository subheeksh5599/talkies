// Thin client for the Sarvam APIs Talkies uses. The key never leaves the server.

const BASE = "https://api.sarvam.ai";

export class SarvamError extends Error {
  constructor(public status: number, public step: string, message: string) {
    super(message);
  }
}

export function apiKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new SarvamError(500, "config", "SARVAM_API_KEY is not set on the server");
  return key;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** POST/GET with retries on 429 and 5xx. Throws SarvamError with the step name on failure. */
export async function sarvam<T = unknown>(
  step: string,
  path: string,
  init: { method?: string; json?: unknown; body?: BodyInit; headers?: Record<string, string>; timeoutMs?: number; tries?: number } = {},
): Promise<T> {
  const headers: Record<string, string> = { "api-subscription-key": apiKey(), ...(init.headers ?? {}) };
  let body = init.body;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  }
  let last = "";
  const tries = init.tries ?? 5;
  for (let attempt = 0; attempt < tries; attempt++) {
    const res = await fetch(BASE + path, {
      method: init.method ?? (body ? "POST" : "GET"),
      headers,
      body,
      signal: AbortSignal.timeout(init.timeoutMs ?? 60_000),
    });
    if (res.ok) return (await res.json()) as T;
    last = (await res.text()).slice(0, 400);
    if (res.status === 429 || res.status >= 500) {
      if (attempt === tries - 1) break;
      const wait = Number(res.headers.get("retry-after")) * 1000 || 800 * 2 ** attempt;
      await sleep(Math.min(wait, 6000));
      continue;
    }
    throw new SarvamError(res.status, step, last);
  }
  throw new SarvamError(429, step, `gave up after retries: ${last}`);
}

/** OpenAI-compatible chat on Sarvam (105B or a Token Factory model). Returns the message text. */
export async function chat(
  step: string,
  model: string,
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  opts: { reasoning?: "none" | "low" | "medium" | "high"; maxTokens?: number; temperature?: number; tries?: number; timeoutMs?: number } = {},
): Promise<string> {
  const json: Record<string, unknown> = {
    model,
    messages,
    max_tokens: opts.maxTokens ?? 4000,
    temperature: opts.temperature ?? 0.2,
  };
  if (opts.reasoning) json.reasoning_effort = opts.reasoning;
  const out = await sarvam<{ choices: { message: { content: string | null }; finish_reason: string }[] }>(
    step,
    "/v2/chat/completions",
    { json, timeoutMs: opts.timeoutMs ?? 90_000, tries: opts.tries },
  );
  const text = out.choices?.[0]?.message?.content;
  if (!text) throw new SarvamError(502, step, `empty reply (finish: ${out.choices?.[0]?.finish_reason})`);
  return text;
}

/**
 * Ask the first model that answers. One that is overloaded, down or slow is passed over at once, and
 * only the last one is waited for. A bad request, a missing key or no credits would fail on every
 * model, so those are thrown straight away.
 */
export async function chatAny(
  step: string,
  models: string[],
  messages: Parameters<typeof chat>[2],
  opts: Parameters<typeof chat>[3] = {},
): Promise<{ text: string; model: string }> {
  for (const model of models.slice(0, -1)) {
    try {
      return { text: await chat(step, model, messages, { ...opts, tries: 1, timeoutMs: 20_000 }), model };
    } catch (e) {
      if (e instanceof SarvamError && (e.step === "config" || (e.status !== 429 && e.status < 500))) throw e;
      console.warn(`[${step}] ${model} did not answer, trying the next model`);
    }
  }
  const model = models[models.length - 1];
  return { text: await chat(step, model, messages, { ...opts, tries: 3 }), model };
}

/** Pull the first JSON object out of a model reply. */
export function parseJsonObject<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON object in reply");
  return JSON.parse(text.slice(start, end + 1)) as T;
}
