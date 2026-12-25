# Talkies

**Photograph a page of any book. Hear it performed.**

Talkies turns a printed page into a radio drama. It reads the photo, works out who says every line, gives each character their own voice, and plays the page with a narrator and a mood for every line. Turn the page, photograph it again, and the same people keep the same voices.

It works on Indian-language books first. The sample on the home page is a page of Premchand's *माँ* from a 1946 print, read straight off the scan.

## What happens to a page

| Step | What runs | Why it is there |
|---|---|---|
| 1. Read | **Sarvam Document AI** (Sarvam Vision) parses the photo; **text-lid** names the language | Old prints, Devanagari and ten other scripts come back as clean paragraphs in reading order |
| 2. Cut | `src/lib/split.ts` cuts the page into pieces at sentence ends, quotes and dialogue dashes | Hindi prose marks speech with a dash after the verb (`करुणा ने पूछा-क्या…`). The splitter knows the speech verbs, so `मरते-मरते` stays whole |
| 3. Direct | A **Sarvam Token Factory** model labels every piece: who performs it and with what emotion | The model only labels numbered pieces. It never rewrites the text, so no word of the book is dropped or invented |
| 4. Cast | **Sarvam Prism** ranks the Bulbul voice catalog for each new character, with a probability per voice | One call casts every role. The top voice nobody else uses wins, so two characters never share a voice |
| 5. Perform | **Bulbul v4 Flash** speaks each line; emotion sets pace, pitch, loudness and expressiveness | The first line plays while the next three are fetched |
| 6. Listen in another language | **Mayura** translates the lines, Prism recasts every role from that language's voices | Read a Hindi book, hear it in Tamil |
| 7. Previously on… | **Sarvam 105B** writes a two-sentence recap of the story so far; the narrator reads it | Pick a book back up a week later and remember where it stopped |

The cast list is kept per book. A character found on page 1 is passed to the director on page 2, so "the boy", a nickname or "he" still maps to the same person and the same voice.

## The voice catalog is measured, not guessed

`src/lib/voices.json` lists 261 Bulbul v4 Flash personas. A persona's gender is implied by its name, but names can mislead, so `scripts/measure_voice_pitch.py` synthesised one line per voice and measured its median pitch (YIN). Only the 220 voices whose name and measured pitch agree are offered to the casting step. Five names that are used for both genders are settled by pitch alone.

## Measured on a real page

Page 43 of *Mansarovar, part 1* (1946 scan, archive.org), on the local server:

- reading the photo: 3.5 s
- directing 47 pieces into 32 spoken lines: 1.4 s
- casting narrator and two characters: 0.3 s
- first line on air about 6 s after the photo is sent

Every speaker label on that page was correct, including the untagged lines in a two-person conversation and the line where the speaker's name comes after the dash.

## Run it

Requirements: Node 20+, a Sarvam API key.

```bash
git clone https://github.com/subheeksh5599/talkies
cd talkies
npm install
cp .env.example .env.local      # put your key in SARVAM_API_KEY
npm run dev                     # http://localhost:3000
```

Open the page, press play on the sample, or press **Photograph a page** (on a phone it opens the camera). Use a flat, well-lit photo of one page.

| Variable | Required | Meaning |
|---|---|---|
| `SARVAM_API_KEY` | yes | Server-side key for every Sarvam call. Never sent to the browser |
| `DIRECTOR_MODEL` | no | Chat model that labels speakers. Default `deepseekv4.1-flash-1017-interactive` on Token Factory |

## Layout

```
src/lib/reader.ts     Document AI job, language ID, Mayura translation
src/lib/split.ts      page -> pieces, never changing a word
src/lib/director.ts   speaker + emotion labels, merged into spoken lines
src/lib/casting.ts    Prism voice casting
src/lib/voice.ts      Bulbul v4 Flash with emotion prosody
src/lib/recap.ts      "previously on" with Sarvam 105B
src/app/api/*         read, direct, speak, translate, recap
src/app/Theater.tsx   the player
scripts/              how the voice catalog was built and measured
```

Books are saved in the browser's local storage on the listener's device. Nothing is stored on the server.

## Limits

- One page per photo. A sentence split across two pages is joined only by the director's context, not by the text.
- Bengali, Gujarati and Malayalam have few Bulbul voices, so those books borrow Hindi and English personas speaking that language.
- Page 1 of the sample plays a saved performance recorded on 25 Dec 2026, so the home page works without spending credits. Every other page, including "Perform the next page live", runs the full pipeline.
