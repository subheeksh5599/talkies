// Reading the page: Sarvam Document AI (Sarvam Vision) parses the photo, Mayura's language ID names the language.

import { sarvam, SarvamError, apiKey } from "./sarvam";
import { paragraphsFromBlocks } from "./split";
import { LANGS, type Lang } from "./types";

type Block = { layout_tag?: string; text?: string; reading_order?: number };
type Results = { documents?: { error?: string; pages?: { blocks?: Block[] }[] }[] };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function readPage(file: Blob, filename: string, language?: Lang): Promise<string[]> {
  const form = new FormData();
  form.append("file", file, filename);
  form.append("output_format", "md");
  if (language) form.append("language", language);
  const job = await sarvam<{ job_id: string }>("read", "/doc-ai/v1/job/parse", { body: form });

  const started = Date.now();
  let status = "pending";
  while (Date.now() - started < 50_000) {
    const s = await sarvam<{ status: string }>("read", `/doc-ai/v1/job/${job.job_id}/status`);
    status = s.status;
    if (["completed", "partially_completed", "failed", "rejected"].includes(status)) break;
    await sleep(900);
  }
  if (status !== "completed" && status !== "partially_completed") {
    throw new SarvamError(502, "read", `page reading ended as "${status}"`);
  }
  // /results is gzip-encoded even unasked; fetch handles it.
  const res = await fetch(`https://api.sarvam.ai/doc-ai/v1/job/${job.job_id}/results`, {
    headers: { "api-subscription-key": apiKey() },
  });
  if (!res.ok) throw new SarvamError(res.status, "read", await res.text());
  const data = (await res.json()) as Results;
  const blocks: Block[] = [];
  for (const d of data.documents ?? []) {
    if (d.error) throw new SarvamError(502, "read", d.error);
    for (const p of d.pages ?? []) {
      blocks.push(...[...(p.blocks ?? [])].sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)));
    }
  }
  return paragraphsFromBlocks(blocks);
}

export async function identifyLanguage(text: string): Promise<Lang> {
  const r = await sarvam<{ language_code?: string }>("language", "/text-lid", { json: { input: text.slice(0, 900) } });
  const code = r.language_code as Lang | undefined;
  return code && LANGS.some((l) => l.code === code) ? code : "hi-IN";
}

/** Mayura translation, used when the listener picks another language than the book's. */
export async function translateAll(texts: string[], from: Lang, to: Lang): Promise<string[]> {
  const out: string[] = new Array(texts.length);
  let i = 0;
  async function worker() {
    while (i < texts.length) {
      const k = i++;
      const r = await sarvam<{ translated_text: string }>("translate", "/translate", {
        json: { input: texts[k].slice(0, 990), source_language_code: from, target_language_code: to, model: "mayura:v1", mode: "formal" },
      });
      out[k] = r.translated_text;
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return out;
}
