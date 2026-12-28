# API

All routes are `POST` on the same origin. Errors are JSON `{ "error": "...", "step": "..." }`, where `step` names the stage that failed (`input`, `read`, `language`, `director`, `casting`, `voice`, `translate`, `hearing`, `dictating`, `character`, `recap`, `quiz`, `marking`, `limit`, `config`, `server`). A `402` means the Sarvam account is out of credits.

A `429` with step `limit` means this visitor has used their share for now; `Retry-After` says how many seconds to wait. The limits are `LIMIT_READ` for `/api/read`, `LIMIT_SPEAK` for `/api/speak` and `LIMIT_THINK` for the rest, each per ten minutes and per server. A `429` with any other step means Sarvam itself is busy.

| Route | Body | Returns | Sarvam |
|---|---|---|---|
| `/api/read` | multipart: `file` (JPEG/PNG photo or one-page PDF, up to 8 MB), optional `language` | `{ paragraphs, lang }` | Document AI, text-lid |
| `/api/direct` | JSON: page text, cast so far, language, optional `present` (ids of the cast who may be on this page) | spoken lines with speaker and emotion, new cast with voices | Token Factory model, Prism |
| `/api/speak` | JSON: `{ text, voice, lang, emotion, pitch? }` | `audio/mpeg` | Bulbul v4 Flash |
| `/api/translate` | JSON: `{ texts, from, to, cast, opening }` | `{ texts, narrator, picks }` | Mayura, Prism |
| `/api/recap` | JSON: `{ story, lang, title }` | `{ text }` | Sarvam 105B |
| `/api/ask` | multipart, below | answer JSON, below | Saaras v4, Sarvam 105B, Bulbul v4 Flash |
| `/api/quiz` | JSON, below | questions, below | Token Factory model |
| `/api/note` | multipart: `audio` (up to 30 s), optional `names` (JSON list of the characters met so far) | `{ text, heard, ms }`: the finished note, and the exact words. `422` if there is no sentence in it | Dictate |
| `/api/mark` | multipart, below | mark and reply, below | Saaras v4, Token Factory model, Sarvam 105B, Bulbul v4 Flash |

## `/api/ask`

Ask one character one question, by voice or by text.

Form fields:

| Field | Required | Meaning |
|---|---|---|
| `payload` | yes | JSON `{ book, at: { page, seg }, character, listen, history? }`. `book` is the saved book (pages, segments, cast with voices). `at` is the line the listener stopped on. `character` is a cast id. `listen` is the listening language. `history` is up to 6 earlier `{ q, a }` turns with this character |
| `audio` | one of these | Recording of the question, up to 30 s (webm/opus, mp4, wav, mp3) |
| `question` | one of these | Typed question, up to 500 characters |

Response `200`:

```json
{
  "question": "करुणा, तुमने डॉक्टर को क्यों नहीं बुलाया?",
  "questionLang": "hi-IN",
  "answer": "उन्होंने मना किया था, कहा कि अब किसी डॉक्टर से कोई आशा नहीं है।",
  "emotion": "sad",
  "voice": "shalini_hi_companion",
  "model": "sarvam-105b-conversations",
  "audio": "<base64 mp3>",
  "ms": { "hear": 240, "think": 183, "voice": 843 }
}
```

Rules enforced on the server:

- The story is cut at `at` before the model sees it, so later lines can never leak into an answer.
- The answer is in the language the question was asked in (Saaras for speech, text-lid for typed text).
- `400` if the character is unknown, `at` is outside the book, or the character hasn't spoken yet at `at`.
- `422` if the recording holds no question (silence comes back as nothing, or as a lone character name).
- If the dialogue model fails, `sarvam-105b` answers instead; `model` says which one did.

## `/api/quiz`

Three questions about the story so far, each asked by the narrator or by a character who has already spoken.

Body: `{ book, at: { page, seg }, listen, had? }`. `had` holds questions already asked, up to 40, so they are not asked again.

Response `200`:

```json
{
  "questions": [
    {
      "asker": "aditya",
      "question": "What did I finally admit to Karuna about my health?",
      "answer": "Aditya admitted that he had contracted tuberculosis.",
      "line": 17
    }
  ],
  "ms": 1095
}
```

`line` counts from 1 across the whole book. Rules enforced on the server:

- The story is cut at `at` before the model sees it.
- A question is dropped if its asker hasn't spoken, its line hasn't been heard, the words it quotes are on no heard line, it is not in the listening language, it contains its own answer, or it was asked before. There can be fewer than three.
- `422` if none is left.

## `/api/mark`

Mark one answer. The person who asked replies in their own voice.

Form fields:

| Field | Required | Meaning |
|---|---|---|
| `payload` | yes | JSON `{ book, at, card: { asker, question, answer, line }, asked, listen, tryAgain? }`. `card` is a question from `/api/quiz`. `asked` is the language it was written in. With `tryAgain`, a miss is not answered yet |
| `audio` | one of these | Recording of the answer, up to 30 s |
| `answer` | one of these | Typed answer, up to 500 characters |

Response `200`:

```json
{
  "said": "He told her that he has tuberculosis.",
  "lang": "en-IN",
  "mark": "right",
  "reply": "Yes, you are absolutely right. I finally admitted to Karuna that I had tuberculosis.",
  "emotion": "warm",
  "voice": "ratan_hi_latenight",
  "audio": "<base64 mp3>",
  "ms": { "hear": 205, "think": 702, "voice": 1069 }
}
```

Rules enforced on the server:

- `mark` is `right`, `partly` or `missed`. It compares meaning, so another language, other words or a single word can be right.
- A miss with `tryAgain` returns only `said`, `lang`, `mark` and `ms`. The true answer is not in it.
- The reply is in the language of the answer. An answer of one or two words counts as the language of the question, unless its script says otherwise.
- `400` if the question is about a line past `at`, the asker hasn't spoken yet, or the question or expected answer is missing or over 300 characters.
- `422` if the recording holds no answer. A lone character name counts as none, because that is also how silence can come back.
