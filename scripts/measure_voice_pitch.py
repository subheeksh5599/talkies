"""Measure every Bulbul v4 Flash persona's median pitch and keep only voices whose
name-implied gender agrees with the measurement. Writes src/lib/voices.json.

Usage: SARVAM_API_KEY=... python3 scripts/measure_voice_pitch.py   (run build_voices.py first)
"""
import base64, concurrent.futures as cf, json, os, time, urllib.error, urllib.request, wave
import numpy as np

KEY = os.environ["SARVAM_API_KEY"]
CACHE = "scripts/.voice-samples"
LINE = {"hi-IN": "आज मौसम बहुत सुहाना है।", "en-IN": "The weather is lovely today.", "bn-IN": "আজ আবহাওয়া খুব সুন্দর।",
        "gu-IN": "આજે હવામાન ખૂબ સરસ છે.", "kn-IN": "ಇಂದು ಹವಾಮಾನ ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ.", "ml-IN": "ഇന്ന് കാലാവസ്ഥ വളരെ നല്ലതാണ്.",
        "mr-IN": "आज हवामान खूप छान आहे.", "od-IN": "ଆଜି ପାଣିପାଗ ବହୁତ ସୁନ୍ଦର।", "pa-IN": "ਅੱਜ ਮੌਸਮ ਬਹੁਤ ਸੁਹਾਵਣਾ ਹੈ।",
        "ta-IN": "இன்று வானிலை மிகவும் நன்றாக உள்ளது.", "te-IN": "ఈ రోజు వాతావరణం చాలా బాగుంది."}
AMBIGUOUS = {"mani", "harpreet", "suman", "soumya", "mrunal"}  # names used by both genders


def yin_f0(pcm, sr):
    """Median pitch by YIN (cumulative mean normalised difference), robust to octave errors."""
    x = pcm.astype(np.float64) / 32768.0
    win, hop = int(sr * 0.04), int(sr * 0.01)
    tmin, tmax = int(sr / 400), int(sr / 70)
    vals = []
    for s in range(0, len(x) - win - tmax, hop):
        fr = x[s:s + win + tmax]
        if np.sqrt(np.mean(fr[:win] ** 2)) < 0.02:
            continue
        d = np.array([np.sum((fr[:win] - fr[t:t + win]) ** 2) for t in range(tmax + 1)])
        cm = np.concatenate([[1.0], d[1:] * np.arange(1, tmax + 1) / np.maximum(np.cumsum(d[1:]), 1e-12)])
        below = np.where(cm[tmin:] < 0.15)[0]
        if len(below) == 0:
            continue
        t = tmin + below[0]
        while t + 1 <= tmax and cm[t + 1] < cm[t]:
            t += 1
        vals.append(sr / t)
    return float(np.median(vals)) if vals else None


def sample(v):
    path = f"{CACHE}/{v['id']}.wav"
    if not os.path.exists(path):
        body = json.dumps({"text": LINE[v["lang"]], "target_language_code": v["lang"], "model": "bulbul:v4-flash",
                           "speaker": v["id"], "speech_sample_rate": 16000}).encode()
        req = urllib.request.Request("https://api.sarvam.ai/text-to-speech", data=body,
                                     headers={"api-subscription-key": KEY, "Content-Type": "application/json"})
        for attempt in range(6):
            try:
                a = json.load(urllib.request.urlopen(req, timeout=60))
                break
            except urllib.error.HTTPError as e:
                if e.code == 429 and attempt < 5:
                    time.sleep(2 * (attempt + 1))
                    continue
                return v["id"], None
        open(path, "wb").write(base64.b64decode(a["audios"][0]))
    w = wave.open(path)
    return v["id"], yin_f0(np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16), w.getframerate())


def main():
    os.makedirs(CACHE, exist_ok=True)
    voices = json.load(open("voices.json"))
    with cf.ThreadPoolExecutor(2) as ex:
        f0 = dict(ex.map(sample, voices))
    for v in voices:
        hz = f0.get(v["id"])
        v["f0"] = round(hz, 1) if hz else None
        measured = None if hz is None else ("female" if hz >= 175 else "male" if hz <= 145 else None)
        if v["name"] in AMBIGUOUS:
            v["gender"], v["cast"] = measured, measured is not None
        else:
            v["cast"] = measured == v["gender"]
    json.dump(voices, open("src/lib/voices.json", "w"), indent=1, ensure_ascii=False)
    print(sum(v["cast"] for v in voices), "castable of", len(voices))


if __name__ == "__main__":
    main()
