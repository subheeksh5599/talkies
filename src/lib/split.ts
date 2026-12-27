// Cuts a printed page into performable pieces without changing a single word.
// The model only labels pieces, so it can never drop, add or rewrite text.

// Words that introduce speech in Hindi/Urdu prose, where a hyphen or dash follows the verb:
// "करुणा ने पूछा-क्या तुमने मुझे पुकारा है?"
const SPEECH_VERBS = [
  "कहा", "कही", "कहे", "कहती", "कहता", "कहते", "पूछा", "पूछी", "पूछे", "बोला", "बोली", "बोले", "बोलीं",
  "सोचा", "सोची", "सोचे", "चिल्लाया", "चिल्लाई", "चिल्लाए", "पुकारा", "पुकारी", "हिलाया", "हिलाकर",
  "लगा", "लगी", "लगे", "दिया", "दी", "उठा", "उठी", "आई", "आया", "गरजा", "डाँटा", "समझाया", "टोका",
  "जवाब", "उत्तर", "कहकर", "बोलकर", "मुस्कराया", "मुस्कराई", "हँसा", "हँसी", "रोई", "चीखी", "चीखा",
];

// An apostrophe between letters ("don't") neither opens nor closes a quotation.
const QUOTE = /("[^"]{1,600}"|“[^”]{1,600}”|‘(?:[^’]|’(?=[\p{L}\p{M}])){6,600}’(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])'(?:[^']|'(?=[\p{L}\p{M}])){8,600}'(?![\p{L}\p{M}]))/u;

function splitSentences(p: string): string[] {
  // Keep the end mark with its sentence. Danda (।), its OCR look-alike (|), ?, ! and full stops.
  const out: string[] = [];
  let buf = "";
  for (let i = 0; i < p.length; i++) {
    buf += p[i];
    const ch = p[i];
    const next = p[i + 1] ?? " ";
    if ("।|?!॥".includes(ch) && next === " ") {
      out.push(buf.trim());
      buf = "";
    } else if (ch === "." && next === " " && /[A-Z"“‘]/.test(p[i + 2] ?? "")) {
      out.push(buf.trim());
      buf = "";
    }
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function splitDialogueDashes(s: string): string[] {
  // Em/en dash and spaced hyphens always mark a turn or a break.
  const parts = s.split(/\s*[—–]\s*|\s+-\s*|\s*-\s+|\s*--\s*/);
  const out: string[] = [];
  for (const part of parts) {
    // An unspaced hyphen splits only after a speech verb, so "मरते-मरते" stays whole.
    const m = part.match(new RegExp(`^(.*?(?:${SPEECH_VERBS.join("|")}))-(\\S.*)$`));
    if (m) out.push(m[1], m[2]);
    else out.push(part);
  }
  return out;
}

export function splitPage(paragraphs: string[]): string[] {
  const pieces: string[] = [];
  for (const raw of paragraphs) {
    const p = raw.replace(/\s+/g, " ").trim();
    if (!p) continue;
    // Quotations come out whole, so "How? Why?" stays with its speaker and "said Alice" does not.
    // An odd straight quote means one was misread, and pairs can't be trusted past a sentence.
    const paired = (p.match(/"/g)?.length ?? 0) % 2 === 0;
    for (const part of paired ? [p] : splitSentences(p)) {
      for (const chunk of part.split(QUOTE)) {
        if (!chunk) continue;
        const subs = QUOTE.test(chunk) && chunk.length > 2 ? [chunk] : splitSentences(chunk.trim()).flatMap(splitDialogueDashes);
        for (const s of subs) {
          const t = s.trim();
          if (t.replace(/["“”‘’'—–\-\s.,!?।|]/g, "")) pieces.push(t);
        }
      }
    }
  }
  return pieces;
}

/** Text to speak: strip quote marks and stray dashes so the voice doesn't read them. */
export function speakable(t: string): string {
  return t.replace(/^["“‘'\s—–-]+|["”’'\s—–-]+$/g, "").replace(/\s+/g, " ").trim();
}

/** Join OCR line breaks inside a paragraph; drop running heads and page numbers. */
export function paragraphsFromBlocks(blocks: { layout_tag?: string; text?: string }[]): string[] {
  const skip = new Set(["header", "footer", "page-number", "page-header", "page-footer", "image", "table"]);
  return blocks
    .filter((b) => b.text && !skip.has(b.layout_tag ?? ""))
    .map((b) => (b.text ?? "").replace(/-\s*\n\s*/g, "-").replace(/\s*\n\s*/g, " ").trim())
    .filter((t) => t.length > 1);
}
