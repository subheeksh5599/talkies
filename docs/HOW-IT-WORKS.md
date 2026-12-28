# How Talkies works

The design in detail: what happens to a page, which file keeps each promise, what was measured, and what went wrong on the way. The short version is in the [README](../README.md).

## The problem I set out to solve

A page of Hindi prose is hard to hand to a plain text-to-speech voice. Dialogue is often marked by nothing but a dash after the verb: `करुणा ने पूछा-क्या तुमने मुझे पुकारा है?` There are no quotation marks, and in a two-person conversation the next line may not name a speaker at all. Read in one flat voice, you cannot tell who is talking.

So there were three things to get right: find the speaker of every line, keep each person's voice the same from page to page, and never lose or invent a word along the way.

## Architecture

```mermaid
flowchart TB
  subgraph Browser
    direction LR
    dash["dash/*<br/>six pages"] --> stage["stage.ts<br/>playback, asking, remembering"]
    stage --> recall["recall.ts<br/>when a question comes back"]
    stage --> store["store.ts + photos.ts<br/>books, questions and photos on this device"]
  end
  subgraph Server["Next.js routes"]
    direction LR
    read["/api/read"]
    direct["/api/direct"]
    speak["/api/speak"]
    ask["/api/ask"]
    quiz["/api/quiz"]
    mark["/api/mark"]
    more["/api/translate<br/>/api/recap"]
  end
  subgraph Sarvam
    direction LR
    doc["Document AI"]
    tf["Token Factory"]
    prism["Prism"]
    bulbul["Bulbul v4 Flash"]
    saaras["Saaras v4"]
    llm["Sarvam 105B"]
    mayura["Mayura"]
  end
  stage --> read --> doc
  stage --> direct --> tf
  direct --> prism
  stage --> speak --> bulbul
  stage --> ask --> saaras
  ask --> llm
  ask --> bulbul
  stage --> quiz --> tf
  stage --> mark --> saaras
  mark --> tf
  mark --> llm
  mark --> bulbul
  stage --> more --> mayura
  more --> llm
  more --> prism
```

The browser holds the book and sends only what a step needs. The server holds the API key and no books. Every Sarvam call goes through `src/lib/sarvam.ts`, which retries when the service is busy and names the step that failed.

One spoken question, start to finish:

```mermaid
sequenceDiagram
  participant L as Listener
  participant B as Browser
  participant A as /api/ask
  participant S as Sarvam
  L->>B: stops at line 14 and speaks
  B->>A: recording, book, position, character
  A->>S: Saaras v4, primed with the character names
  S-->>A: the question and its language
  A->>A: cut the story at line 14
  A->>S: Sarvam 105B, as the character
  S-->>A: a mood and an answer
  A->>S: Bulbul, in the character's voice
  S-->>A: audio
  A-->>B: question, answer, audio, timings
  B-->>L: the character answers
```

One answer on the Remember page:

```mermaid
sequenceDiagram
  participant L as Listener
  participant B as Browser
  participant A as /api/mark
  participant S as Sarvam
  B-->>L: Karuna asks, in her own voice
  L->>B: answers out loud
  B->>A: recording, question, book, position
  A->>S: Saaras v4
  S-->>A: the answer and its language
  A->>S: Token Factory: right, partly or missed?
  alt first miss
    A-->>B: missed, with no answer given away
    B-->>L: plays the line before it, and asks again
  else any other result
    A->>S: Sarvam 105B, as Karuna
    A->>S: Bulbul, in Karuna's voice
    A-->>B: mark, reply, audio
    B-->>L: she replies, and the question gets a new date
  end
```

All routes are `POST`. Fields and error codes are in [docs/API.md](API.md).

| Route | Does |
|---|---|
| `/api/read` | Photo or one-page PDF to paragraphs and a language |
| `/api/direct` | Paragraphs to spoken lines, plus voices for new characters |
| `/api/speak` | One line to mp3 |
| `/api/ask` | One question to one character, spoken or typed |
| `/api/quiz` | Three questions about the story so far, each asked by someone in it |
| `/api/mark` | One answer, spoken or typed, to a mark and a spoken reply |
| `/api/translate` | Lines in another language, with every role cast again |
| `/api/recap` | A short "previously on" |

## From photo to performance, step by step

| Step | What happens | Why it is there |
|---|---|---|
| 1. Read | Document AI parses the photo, then the language is identified | Old prints in eleven languages come back as paragraphs in reading order |
| 2. Cut | `src/lib/split.ts` cuts at sentence ends, quotes and dialogue dashes | It knows the speech verbs, so `मरते-मरते` stays whole |
| 3. Direct | A model labels each numbered piece with a speaker and a mood | It returns labels, never text |
| 4. Cast | Prism ranks the catalog for every new role in one call | The best voice nobody else is using wins |
| 5. Perform | Bulbul speaks each line; mood sets pace, pitch and loudness | The first line plays while the next ones are fetched |
| 6. Ask | The story is cut at your line, then the character answers | A character cannot spoil what it was never sent |
| 7. Remember | Someone in the story asks you what happened, marks your answer on meaning and replies | You find out what you missed while the story is still fresh |
| 8. Come back | A right answer rests 10 minutes, then 1, 3, 7 and 21 days. A miss starts again | You are asked again before you forget |

The cast list belongs to the book. A character found on page 1 is passed to the director on page 2, so "the boy", a nickname or "he" still maps to the same person and the same voice.

## Where each guarantee is enforced

| Guarantee | Module | The test that covers it |
|---|---|---|
| Cutting a book into pages never changes its words | `src/lib/pages.ts` | `a book is cut into pages without losing or changing a letter` |
| No later line reaches a character | `src/lib/character.ts` | `no later line reaches the model, at any stopping point` |
| No later line reaches the people who quiz you | `src/lib/quiz.ts` | `no line past the stopping point reaches the model that writes questions` |
| A saved question never shows a line you haven't reached | `src/lib/recall.ts` | `a question written further on is not shown either, though its own line is behind` |
| A question points at a real line that holds its answer | `src/lib/quiz.ts` | `the quoted words correct a miscounted line, but never to one that hasn't been heard` |
| Your wrong answer is never repeated back as fact | `src/lib/quiz.ts` | `a wrong answer never reaches the model that replies, so it can't be repeated as fact` |
| Cutting a page never changes its words | `src/lib/split.ts` | `no letter of the real page is lost or added by cutting it` |
| Two roles never share a voice | `src/lib/casting.ts` | `two roles that want the same voice get different ones` |
| A voice stays with its character on later pages | `src/lib/casting.ts` | `a voice already used on an earlier page is not given to a newcomer` |
| A character who hasn't spoken can't be asked | `src/lib/book.ts` | `a character can be asked only after their first line` |
| Only voices with a measured pitch are cast | `src/lib/voices.json` | `every voice offered to casting has a gender and a measured pitch` |

If a language runs out of separate voices, the second role is shifted in pitch so the two still sound different.

## What was measured

Page 43 of *Mansarovar, part 1*, from a [1946 scan](https://archive.org/details/in.ernet.dli.2015.539223), on a local server with real calls:

| Step | Time |
|---|---|
| Reading the photo | 3.5 s |
| Directing 47 pieces into 32 spoken lines | 1.4 s |
| Casting a narrator and two characters | 0.3 s |
| First line on air, from sending the photo | about 6 s |

Every speaker label on that page was correct, including the untagged lines of a two-person conversation.

A spoken Hindi question to Karuna came back as a spoken Hindi answer in 1.3 s: hearing 0.24 s, answer 0.18 s, voice 0.84 s.

**The marking.** I wrote 28 answers in English, Hindi and Tamil to nine questions about the page: right ones, vague ones and wrong ones. Each was marked two to four times by the finished prompt, 58 marks in all:

| Language | Right | Partly | Missed |
|---|---|---|---|
| English | 6 of 6 | 6 of 6 | 6 of 6 |
| Hindi | 5 of 6 | 6 of 6 | 6 of 6 |
| Tamil | 10 of 10 | 6 of 6 | 6 of 6 |

The one it got wrong was a right answer marked partly right. Judging takes about 0.4 s. The other eight languages use the same prompt and have not been measured.

**The voices.** `src/lib/voices.json` lists 261 Bulbul v4 Flash personas. `scripts/measure_voice_pitch.py` had each one speak a line and measured its median pitch. Casting is offered only the 220 whose name and measured pitch agree. They run from 76 to 348 Hz.

## Engineering decisions and the traps that taught me something

- **The model labels, it does not write.** Asking a model to return the script risks a dropped or improved sentence. Talkies numbers the pieces and asks for labels, so the text you hear comes from the page.
- **A hyphen is not always a dash.** Splitting on every hyphen broke `मरते-मरते` in half. An unspaced hyphen now splits only after a speech verb.
- **Browsers label recordings `audio/webm;codecs=opus`.** The speech service accepts only `audio/webm`, so every question asked through a real microphone failed while typed ones worked. The type is now trimmed before sending, and a test holds it there.
- **Memory can make a character forget.** Karuna's earlier "I don't know" was sent back as chat history, and she repeated it after being told the answer. Only turns from the same line are sent now.
- **"Say you don't know" is too easy to obey.** With that rule first, Karuna sometimes denied knowing what Aditya had just told her. The prompt now makes her look through what she was told before she may say it. In 30 live runs across English, Hindi and Tamil, she didn't know at line 9 and did at line 32 every time.
- **A judge should not be a character.** Asked to mark as Aditya, the model marked "TB" down because Aditya had more to say. One model now judges, in nobody's voice, and another replies as him.
- **The reply sees only what it needs.** Shown a wrong answer, a character once repeated it as if it had happened. Now a wrong answer stops at the judge.
- **A hint should come from the book.** After a first miss you hear the line just before the answer. It is already recorded or already on the page, so nothing has to be made up.
- **A label is not the language.** An English answer in an Indian accent was written down correctly in English and labelled Malayalam, so the reply came back in Malayalam. The label now counts only when it matches the letters.
- **Silence can come back as a name.** The recogniser is primed with character names, so an empty recording sometimes returned "Karuna". A lone name is treated as no question.

## The app

`/dashboard` keeps one performance playing while you move between pages.

| Page | What you do there |
|---|---|
| Perform | Read the script with speaker and mood beside every line. Click a line to play from it, show the photo next to it, or hear a recap. On a first visit, **Hear a scene** starts where the characters start talking |
| Ask a character | Drag the slider to where the story stops, then type or speak |
| Remember | Answer the questions the people in the book ask you, out loud or typed. See what you remembered and when each question comes back |
| Notes | Say or type a thought at the line you stopped at. Play from that line again, see your exact words, or copy every note |
| Cast | See every role, its voice, pitch and line count. Hear a role or give it another voice |
| Voices | Search the 220 voices and try any of them on the line you stopped on |
| Library | Add a PDF, EPUB, text or photos, search for a free book, or start a classic. Open, rename and remove your books |

The first single-page player is at `/player`.

## Security and privacy

- The API key stays on the server. Browser code calls only this app's own routes.
- Books, positions, conversations and questions are kept in the browser's local storage. Photos and the rest of an opened book are in its IndexedDB. There is no account and no server database.
- A PDF or EPUB stays on the device. Only the page about to be performed is sent on.
- Searches and free books go straight from the browser to Wikisource.
- Page photos, lines, questions and answers are sent to Sarvam to be read, spoken, answered and marked.
- Uploads are limited in size, and typed questions and answers to 500 characters.
- Each visitor has a limit on every paid route, counted by network address. Over it, the app says when to try again, and the saved sample page still plays. The address comes from the `x-forwarded-for` header, so run it behind a host that sets that header itself.
- The routes have no login.

## Tech stack

| Part | Used for |
|---|---|
| Next.js 16, React 19, TypeScript | App and API routes |
| Zustand | The shared stage |
| Tailwind CSS 4, Base UI, Lucide, Pretendard | Dashboard interface |
| Vitest | Tests |
| Python | Building and measuring the voice catalog |

## Project layout

```
src/lib/content.ts      opens a PDF, EPUB, text file or photos, and gives the next page
src/lib/find.ts         search and chapters from Wikisource
src/lib/markup.ts       running text of a web page or EPUB chapter
src/lib/pages.ts        a whole text into pages, never changing a word
src/lib/dictate.ts      a spoken thought to a finished sentence
src/lib/notes.ts        notes in the order of the story
src/lib/session.ts      lock-screen and headphone buttons
src/lib/starters.ts     the classics on the library page
src/lib/reader.ts       photo to paragraphs, language ID, translation
src/lib/split.ts        page to pieces, never changing a word
src/lib/director.ts     speaker and mood for every piece
src/lib/casting.ts      a voice for every new role
src/lib/voice.ts        speech, with mood as pace, pitch and loudness
src/lib/ear.ts          spoken questions and answers
src/lib/character.ts    answers in character, story cut at your line
src/lib/recap.ts        "previously on"
src/lib/quiz.ts         questions from the characters, marking and replies
src/lib/recall.ts       when a question comes back, and who may see it
src/lib/limit.ts        how much one visitor may use
src/lib/book.ts         rules for lines, positions and voices
src/lib/stage.ts        playback, asking, remembering, casting and saving
src/app/api/            the nine routes
src/app/(home)/         the home page
src/app/dashboard/      the six pages
src/app/player/         the first player
src/components/home/    the button that plays a recorded line
src/components/dash/    dashboard components
src/fonts/pretendard/   the dashboard's typeface and its licence
public/sample/ma/       the sample book and its recordings
scripts/                voice catalog tools, the painted sky and the two live checks
tests/                  146 tests
```
