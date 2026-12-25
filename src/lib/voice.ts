// Turns a segment into Bulbul v4 Flash speech. Emotion becomes pace, pitch, loudness and expressiveness.

import { sarvam } from "./sarvam";
import type { Emotion, Lang } from "./types";

export const TTS_MODEL = "bulbul:v4-flash";

const PROSODY: Record<Emotion, { pace: number; pitch: number; loudness: number; temperature: number }> = {
  calm: { pace: 1.0, pitch: 0, loudness: 1.0, temperature: 0.55 },
  warm: { pace: 0.97, pitch: 0.02, loudness: 1.0, temperature: 0.65 },
  tender: { pace: 0.9, pitch: 0.02, loudness: 0.85, temperature: 0.6 },
  joy: { pace: 1.08, pitch: 0.07, loudness: 1.1, temperature: 0.8 },
  excited: { pace: 1.15, pitch: 0.08, loudness: 1.2, temperature: 0.85 },
  sad: { pace: 0.86, pitch: -0.05, loudness: 0.85, temperature: 0.6 },
  fear: { pace: 1.12, pitch: 0.06, loudness: 1.0, temperature: 0.8 },
  anger: { pace: 1.1, pitch: 0.03, loudness: 1.4, temperature: 0.85 },
  menace: { pace: 0.88, pitch: -0.1, loudness: 1.1, temperature: 0.7 },
  whisper: { pace: 0.88, pitch: -0.02, loudness: 0.6, temperature: 0.5 },
  pain: { pace: 0.82, pitch: -0.04, loudness: 0.8, temperature: 0.7 },
};

export async function speak(opts: { text: string; voice: string; lang: Lang; emotion: Emotion; pitch?: number }) {
  const p = PROSODY[opts.emotion] ?? PROSODY.calm;
  const pitch = Math.max(-0.5, Math.min(0.5, p.pitch + (opts.pitch ?? 0)));
  const res = await sarvam<{ audios: string[] }>("voice", "/text-to-speech", {
    json: {
      text: opts.text.slice(0, 2400),
      target_language_code: opts.lang,
      model: TTS_MODEL,
      speaker: opts.voice,
      pace: p.pace,
      pitch,
      loudness: p.loudness,
      temperature: p.temperature,
      speech_sample_rate: 24000,
      output_audio_codec: "mp3",
    },
  });
  if (!res.audios?.[0]) throw new Error("no audio returned");
  return Buffer.from(res.audios.join(""), "base64");
}
