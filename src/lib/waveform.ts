// Real loudness of the clip that is playing: decode once, keep one peak per bar.

export const BARS = 72;
const cache = new Map<string, Promise<number[]>>();
let ctx: AudioContext | null = null;

/** Loudest sample in each of `bars` equal slices, scaled so the loudest slice is 1. */
export function peaks(samples: ArrayLike<number>, bars = BARS): number[] {
  const out: number[] = [];
  const step = samples.length / bars;
  for (let i = 0; i < bars; i++) {
    let m = 0;
    for (let k = Math.floor(i * step); k < Math.floor((i + 1) * step); k++) m = Math.max(m, Math.abs(samples[k]));
    out.push(m);
  }
  const top = Math.max(...out);
  return top > 0 ? out.map((v) => v / top) : out;
}

export function waveform(url: string): Promise<number[]> {
  let p = cache.get(url);
  if (!p) {
    p = (async () => {
      ctx ??= new AudioContext();
      const buf = await (await fetch(url)).arrayBuffer();
      return peaks((await ctx.decodeAudioData(buf)).getChannelData(0));
    })();
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}
