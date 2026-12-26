// How much one visitor may use the routes that cost money. Counted in this server's memory: with
// several servers each keeps its own count, so this slows a runaway script down rather than stopping it.

export type Kind = "read" | "speak" | "think";

const MINUTE = 60_000;
const WINDOW = 10 * MINUTE;
/** Uses per visitor in ten minutes. A page is about 32 spoken lines, one photo and one direction. */
const DEFAULTS: Record<Kind, number> = { read: 20, speak: 400, think: 100 };

const seen = new Map<string, { n: number; until: number }>();

export class LimitError extends Error {
  constructor(public retryAfter: number) {
    const minutes = Math.ceil(retryAfter / 60);
    super(`You've reached the limit for this visit. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}. The sample page still plays.`);
  }
}

/** LIMIT_READ, LIMIT_SPEAK and LIMIT_THINK. 0 turns a limit off; anything that isn't a number is ignored. */
function allowed(kind: Kind): number {
  const set = process.env[`LIMIT_${kind.toUpperCase()}`]?.trim();
  const n = Number(set);
  return set && Number.isFinite(n) && n >= 0 ? n : DEFAULTS[kind];
}

/** The host puts the visitor's address first. Without a proxy in front, everyone counts as one visitor. */
const visitor = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

/** Call first in every route that uses Sarvam. Throws once the visitor is over the limit. */
export function count(req: Request, kind: Kind, now = Date.now()) {
  const max = allowed(kind);
  if (!max) return;
  const key = `${kind}:${visitor(req)}`;
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
  const old = seen.get(key);
  const mine = old && old.until > now ? old : { n: 0, until: now + WINDOW };
  if (mine.n >= max) throw new LimitError(Math.ceil((mine.until - now) / 1000));
  mine.n++;
  seen.set(key, mine);
}
