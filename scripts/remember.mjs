// Ask for questions at two points of the sample page, then answer one of them three ways, against a
// running Talkies server.
// Usage: node scripts/remember.mjs [http://localhost:3000] [en-IN]
import { readFile } from "node:fs/promises";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const listen = process.argv[3] ?? "en-IN";
const book = JSON.parse(await readFile(new URL("../public/sample/ma/book.json", import.meta.url), "utf8"));
const at = (line) => ({ page: 0, seg: line - 1 });

async function post(path, init) {
  const res = await fetch(base + path, { method: "POST", ...init });
  const reply = await res.json();
  if (res.ok) return reply;
  console.error(`${path}: ${res.status} ${reply.error}`);
  process.exit(1);
}

for (const line of [9, 32]) {
  const { questions } = await post("/api/quiz", { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book, at: at(line), listen }) });
  console.log(`Stopped at line ${line}:`);
  for (const q of questions) console.log(`  ${q.asker}, from line ${q.line}: ${q.question}`);
}

const card = { asker: "aditya", question: "What illness did I admit to Karuna?", answer: "Aditya admitted to Karuna that he had tuberculosis.", line: 17 };
console.log(`\naditya: ${card.question}`);
for (const said of ["you had TB", "that you were very ill", "that you had broken your leg"]) {
  const form = new FormData();
  form.set("payload", JSON.stringify({ book, at: at(32), card, asked: "en-IN", listen }));
  form.set("answer", said);
  const r = await post("/api/mark", { body: form });
  console.log(`  "${said}" is ${r.mark}: ${r.reply}`);
}
