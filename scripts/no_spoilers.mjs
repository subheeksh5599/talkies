// Ask Karuna the same question at two points of the sample page, against a running Talkies server.
// Usage: node scripts/no_spoilers.mjs [http://localhost:3000]
import { readFile } from "node:fs/promises";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const book = JSON.parse(await readFile(new URL("../public/sample/ma/book.json", import.meta.url), "utf8"));
const question = "What did the doctors say?";
console.log(`Question to Karuna: ${question}`);

for (const line of [9, 32]) {
  const form = new FormData();
  form.set("payload", JSON.stringify({ book, at: { page: 0, seg: line - 1 }, character: "karuna", listen: "hi-IN" }));
  form.set("question", question);
  const res = await fetch(`${base}/api/ask`, { method: "POST", body: form });
  const reply = await res.json();
  if (!res.ok) {
    console.error(`line ${line}: ${res.status} ${reply.error}`);
    process.exit(1);
  }
  console.log(`Stopped at line ${line}: ${reply.answer}`);
}
