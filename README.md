<div align="center">

# TALKIES

### Photograph a page of any book. Hear it performed. Remember it.

[![Tests](https://img.shields.io/badge/tests-121%20passing-2ecc71)](#tests)
[![CI](https://github.com/subheeksh5599/talkies/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/subheeksh5599/talkies/actions/workflows/ci.yml)
![Languages](https://img.shields.io/badge/languages-10%20Indian%20%2B%20English-f2b23a)
![Voices](https://img.shields.io/badge/voices-220%20measured-f2b23a)
![Stack](https://img.shields.io/badge/Next.js%2016%20%C2%B7%20TypeScript%20%C2%B7%20Sarvam-14151a)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

**[Live app](https://talkies-ten.vercel.app)** · **[Try it in two minutes](#try-it-in-two-minutes)** · **[Run it](#run-it-locally)** · **[See it in one command](#-see-it-in-one-command)** · **[Architecture](#architecture)** · **[API](docs/API.md)** · **[Status table](#whats-real--the-status-table)**

</div>

**Talkies is for people who follow a story better by ear than in print, and who forget it a week later.** Point a phone at a page and it becomes a radio drama: a narrator, and a different voice for every character. Stop at any line and ask a character what is going on. They know only what you have heard, so they can't spoil it. Then they ask *you*, out loud, and what you forget comes back until you remember it.

It works on a page you photograph yourself, in 10 Indian languages and English, and it reads the author's own words, not a summary.

[![The script performed line by line, with who is speaking and how](docs/media/perform.webp)](https://talkies-ten.vercel.app/dashboard)

```
the words on the page   = the words you hear
one character           = one voice, on every page
what a character knows  = the lines you have heard, and nothing after
what you forget         = what they ask you again
```

## Try it in two minutes

Nothing to install and no account.

1. Open **[the live app](https://talkies-ten.vercel.app/dashboard)** and press **Hear a scene**. Karuna whispers a thought, the narrator takes over, and Aditya calls out to her.
2. Press **Stop here and ask someone**. Set the slider to line 9 and ask Karuna *"What did the doctors say?"* She doesn't know yet. Set it to line 32 and ask again. Now she does, because Aditya has told her.
3. Back on **Perform**, click line 32 so there is a whole scene to remember. Open **Remember**, press **Ask me**, and answer in your own words, in any of the 11 languages, by voice or typing.
4. Press **Add a page**, then **Try the next sample page**, to watch a scan being read, cast and performed live. Or use a photo of your own book.

## How it helps you read more, and remember it

| What gets in the way | What Talkies does |
|---|---|
| Reading in print is slow or tiring | The page is performed, and the script follows along line by line |
| You lose track of who is speaking | Every character has one voice, and keeps it on every page |
| You put the book down and lose the thread | **Previously on** sums up only what you have heard |
| You are confused, but asking online spoils it | Ask the character. Later lines are cut before the question is sent |
| You finish, and forget it | The characters ask you what happened. A miss gets a hint, a second try, and a return date |
| The book is in a language you don't read | Listen to a Hindi page in Tamil, Bengali or eight more |

## Check each claim yourself

Every row can be checked on the live app or in one file.

| The claim | See it in the app | Read it in the code |
|---|---|---|
| A character can't spoil the story | Ask Karuna the same question at line 9 and at line 32 | `src/lib/character.ts`, `tests/spoilers.test.ts` |
| The words are the author's | **Show the photo** beside the script on Perform | `src/lib/split.ts`, `tests/split.test.ts` |
| No two characters share a voice | Open **Cast** and play each role | `src/lib/casting.ts`, `tests/casting.test.ts` |
| It works on a new page, not only the sample | **Add a page**, then **Try the next sample page**, or use your own photo | `src/app/api/read/route.ts`, `src/app/api/direct/route.ts` |
| Answers are marked on meaning | On **Remember**, answer in your own words or in another language | `src/lib/quiz.ts`, `tests/quiz.test.ts` |
| What you forget comes back | Miss a question twice and see when it returns | `src/lib/recall.ts`, `tests/recall.test.ts` |
| One model going down doesn't stop it | | `chatAny` in `src/lib/sarvam.ts`, `tests/backup.test.ts` |

## Screenshots

**Ask a character.** The story is stopped at line 32, and Karuna answers with what Aditya told her.

![Asking Karuna what the doctors said, at line 32](docs/media/ask.webp)

**Remember.** Karuna asks, the listener answers in their own words, and she replies in her own voice.

![Karuna asks a question about the story and replies to the answer](docs/media/remember.webp)

## Live status

| Surface | Status | The evidence |
|---|---|---|
| Live app | Up | [talkies-ten.vercel.app](https://talkies-ten.vercel.app) opens on the dashboard: photograph a page, hear it, ask a character |
| Dashboard | Up | [`/dashboard`](https://talkies-ten.vercel.app/dashboard), six pages over one player |
| Spoken questions | Working | `src/lib/ear.ts`, covered by `tests/ear.test.ts` |
| Remember | Working | `/dashboard/remember`: questions, marking and return dates, covered by `tests/quiz.test.ts` and `tests/recall.test.ts` |
| Sarvam pipeline | Working | Seven Sarvam products, each called from `src/lib/` ([table](#why-sarvam)) |
| Tests | 121 passing | `npm test`, no key needed |

## The 20-second pitch

Many people understand a story in Hindi, Tamil or Bengali better by ear than on the page, and an old print on the shelf rarely comes with an audiobook.

Point a phone at the page instead. Within about ten seconds a narrator starts reading, and when Karuna speaks, a different person speaks. If you lose the thread, stop and ask her. She tells you what has happened to her so far, and she cannot give away the ending, because the ending was never sent to her.

When you stop, she asks *you*. "What did Aditya do when I brought the plate?" Answer out loud in your own words. If you miss, you hear the line just before it and get a second try, then she tells you what happened. The question comes back in ten minutes, then a day, then three.

The first book is Premchand's *माँ*, read straight off a scan of a 1946 print.

## Table of contents

- [Try it in two minutes](#try-it-in-two-minutes)
- [How it helps you read more, and remember it](#how-it-helps-you-read-more-and-remember-it)
- [Check each claim yourself](#check-each-claim-yourself)
- [Screenshots](#screenshots)
- [Live status](#live-status)
- [The 20-second pitch](#the-20-second-pitch)
- [See it in one command](#-see-it-in-one-command)
- [Verify the no-spoilers rule](#verify-the-no-spoilers-rule)
- [Check what the characters ask](#check-what-the-characters-ask)
- [What Talkies is NOT](#what-talkies-is-not)
- [The problem I set out to solve](#the-problem-i-set-out-to-solve)
- [What I built](#what-i-built)
- [Why Sarvam](#why-sarvam)
- [Architecture](#architecture)
- [From photo to performance, step by step](#from-photo-to-performance-step-by-step)
- [Where each guarantee is enforced](#where-each-guarantee-is-enforced)
- [What was measured](#what-was-measured)
- [Engineering decisions and the traps that taught me something](#engineering-decisions-and-the-traps-that-taught-me-something)
- [What's real: the status table](#whats-real--the-status-table)
- [What can go wrong, and the test for it](#what-can-go-wrong-and-the-test-for-it)
- [The app](#the-app)
- [Run it locally](#run-it-locally)
- [Configuration](#configuration)
- [Limitations](#limitations)
- [Security and privacy](#security-and-privacy)
- [Tech stack](#tech-stack)
- [Project layout](#project-layout)
- [Command reference](#command-reference)
- [Tests](#tests)
- [License](#license)

## ▶ See it in one command

After `npm install`, this runs without a key:

```
$ npm test
 RUN  v5.1.2 /Users/subheeksh/talkies
 Test Files  17 passed (17)
      Tests  121 passed (121)
   Start at  12:48:43
   Duration  206ms (tests 42%, import 37%, transform 14%, worker 7%)
```

## Verify the no-spoilers rule

Start the app with a key, then ask Karuna the same question at two points of the same page. At line 9 nobody has told her anything. By line 32 Aditya has.

```
$ node scripts/no_spoilers.mjs http://localhost:3210
Question to Karuna: What did the doctors say?
Stopped at line 9: I do not know yet.
Stopped at line 32: Aditya told me that the doctors have given up and there is no hope for him anymore.
```

The answers are written fresh each time, so the wording changes between runs. What she knows does not.

## Check what the characters ask

This writes questions at two points of the sample page, then answers one of them three ways:

```
$ node scripts/remember.mjs http://localhost:3210
Stopped at line 9:
  narrator, from line 2: What did Aditya do to the plate of food despite knowing he should restrain himself?
  karuna, from line 5: What did I think to myself about how much Aditya usually eats?
  aditya, from line 9: What did Karuna ask me after coming over?
Stopped at line 32:
  narrator, from line 2: What did Aditya do when Karuna brought the plate of food?
  aditya, from line 17: What illness did I reveal to Karuna?
  karuna, from line 22: What did I ask Aditya after he refused the doctor?

aditya: What illness did I admit to Karuna?
  "you had TB" is right: You are absolutely right. I admitted to Karuna that I had tuberculosis.
  "that you were very ill" is partly: You said that you were very ill, and I admitted to Karuna that I had tuberculosis.
  "that you had broken your leg" is missed: I admitted to Karuna that I had tuberculosis.
```

At line 9 nobody has mentioned an illness, so nobody can ask about it. The questions are new each time.

## What Talkies is NOT

- **Not a summary.** Every word you hear in the original language is on the page. The model puts numbers on pieces of text and never rewrites them.
- **Not one voice reading everything.** The narrator and each character are separate voices, and nobody shares one.
- **Not a chatbot about a book.** You talk to a person inside the story, at the moment you stopped.
- **Not a trivia game.** Questions are about what happened and why, never about wording, and there are no points or streaks.
- **Not a book store.** Bring your own page. Books stay in your browser.

## The problem I set out to solve

A page of Hindi prose is hard to hand to a plain text-to-speech voice. Dialogue is often marked by nothing but a dash after the verb: `करुणा ने पूछा-क्या तुमने मुझे पुकारा है?` There are no quotation marks, and in a two-person conversation the next line may not name a speaker at all. Read in one flat voice, you cannot tell who is talking.

So there were three things to get right: find the speaker of every line, keep each person's voice the same from page to page, and never lose or invent a word along the way.

## What I built

1. A reader that turns a photo of an old print into clean paragraphs.
2. A splitter that cuts prose into performable pieces and knows Hindi speech verbs.
3. A director that labels every piece with a speaker and one of 11 moods.
4. A casting step that picks a voice for each new character from 220 measured voices.
5. A stage that plays the page, fetching the next lines while the current one is speaking.
6. Characters you can stop and question, by voice or by typing.
7. Characters who question you back, mark your answer on meaning, and ask again before you forget.
8. A dashboard around all of it, with a script, a cast list, a voice catalog and a library.

## Why Sarvam

| What Talkies needs | Sarvam product | Called from |
|---|---|---|
| Read an old Indian-language print from a photo | Document AI | `src/lib/reader.ts` |
| Name the language of a page or a typed question | Text language ID | `src/lib/reader.ts` |
| Label who speaks every piece, and how | Token Factory model | `src/lib/director.ts` |
| Choose one voice out of dozens, with a probability for each | Prism | `src/lib/casting.ts` |
| Speak a line in a mood | Bulbul v4 Flash | `src/lib/voice.ts` |
| Write questions about the story, and judge the answers | Token Factory model | `src/lib/quiz.ts` |
| Hear a spoken question or answer, and catch the book's names | Saaras v4 | `src/lib/ear.ts` |
| Answer as a character, reply to your answer as one, and write the recap | Sarvam 105B | `src/lib/character.ts`, `src/lib/quiz.ts`, `src/lib/recap.ts` |
| Perform a Hindi book in Tamil | Mayura | `src/lib/reader.ts` |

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

All routes are `POST`. Fields and error codes are in [docs/API.md](docs/API.md).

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

## What's real — the status table

| Item | Status | Proof |
|---|---|---|
| Photo to performed page | Working | `src/app/api/read/route.ts`, `src/app/api/direct/route.ts` |
| Same voices across pages | Working | `tests/casting.test.ts` |
| Spoken and typed questions | Working | `src/app/api/ask/route.ts`, `tests/ear.test.ts` |
| Listening in 10 Indian languages and English | Working | `src/app/api/translate/route.ts` |
| Recap | Working | `src/lib/recap.ts` |
| Remember: questions, spoken answers, a second try, return dates | Working | `src/lib/quiz.ts`, `tests/remember.test.ts` |
| Usage limit on every paid route | Working, best effort | `src/lib/limit.ts`, `tests/limit.test.ts` |
| Hand-picked voices, with undo | Working | `src/components/dash/cast.tsx`, `tests/book.test.ts` |
| Sample page 1 | A saved performance | `public/sample/ma/`, recorded 25 Dec 2026; page 2 runs live |
| Dashboard on the hosted link | Working | [talkies-ten.vercel.app/dashboard](https://talkies-ten.vercel.app/dashboard) |

## What can go wrong, and the test for it

| The problem | The test |
|---|---|
| A long story pushes out its latest part | `a long story keeps its most recent part` |
| A saved position points at a page that was removed | `a saved position on a removed page goes back to the start` |
| Changing one voice changes another role | `recasting one role changes only that role's voice and recordings` |
| A first miss gives the answer away | `a miss with a try left is not answered or spoken, and the last one is` |
| A question is asked in the wrong language, or answers itself | `a question with the wrong language is dropped` |
| Removing a book leaves its questions behind | `removing a book removes its questions, and undo brings them back` |
| One visitor runs up the bill | `a visitor is stopped after the limit and let in again when the ten minutes are over` |
| A raw service error reaches the screen | `a raw service reply never reaches the listener` |
| A small language has too few voices | `a language with too few voices borrows Hindi and English ones` |

## The app

`/dashboard` keeps one performance playing while you move between pages.

| Page | What you do there |
|---|---|
| Perform | Read the script with speaker and mood beside every line. Click a line to play from it, show the photo next to it, or hear a recap. On a first visit, **Hear a scene** starts where the characters start talking |
| Ask a character | Drag the slider to where the story stops, then type or speak |
| Remember | Answer the questions the people in the book ask you, out loud or typed. See what you remembered and when each question comes back |
| Cast | See every role, its voice, pitch and line count. Hear a role or give it another voice |
| Voices | Search the 220 voices and try any of them on the line you stopped on |
| Library | Open, rename and remove books. See how long each page took to read, direct and cast |

The first single-page player is at `/player`.

## Run it locally

You need Node 22.12 or newer and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
git clone https://github.com/subheeksh5599/talkies
cd talkies
npm install
cp .env.example .env.local      # put your key in SARVAM_API_KEY
npm run dev                     # http://localhost:3000
```

1. Open [localhost:3000/dashboard](http://localhost:3000/dashboard) and press **Hear a scene**. The sample page is a saved recording, so it works before you add a key.
2. Press **Add a page**, then **Try the next sample page**, to run the whole pipeline on a real scan.
3. Press **Add a page** again and use your own photo. One flat, well-lit page works best.
4. Open **Ask a character**, choose where the story stops, and ask.
5. Open **Remember** and press **Ask me**. It needs at least six lines heard.

## Configuration

| Variable | Required | Meaning |
|---|---|---|
| `SARVAM_API_KEY` | Yes | Used on the server for every Sarvam call. Never sent to the browser |
| `DIRECTOR_MODEL` | No | The model that labels speakers, writes questions and judges answers. Default `deepseekv4.1-flash-1017-interactive`. If it is down or overloaded, `gemma4` and then `deepseekv4.1-flash-1214` take over |
| `LIMIT_READ` | No | Photos one visitor may have read in ten minutes. Default 20 |
| `LIMIT_SPEAK` | No | Lines one visitor may have spoken in ten minutes. Default 400, about twelve pages |
| `LIMIT_THINK` | No | Everything else in ten minutes: directing, translating, recaps, questions, answers. Default 100 |

Setting a limit to 0 turns it off.

## Limitations

- **One page per photo.** A sentence split across two pages is spoken as two lines.
- **Few voices in some languages.** Bengali, Gujarati and Malayalam borrow Hindi and English voices, which then speak that language.
- **Translation can slip.** A common word that is also a name, such as दीपक (lamp), can come out as a person.
- **Marking is a judgement.** A vague answer can be called right or missed, and a question is now and then less interesting than you would like. The second try helps when a fair answer is called a miss.
- **No reminders outside the app.** The sidebar shows how many questions are waiting, but nothing calls you back once the page is closed.
- **The usage limit is best effort.** Each server counts in its own memory, so on serverless hosting a visitor who reaches several servers gets several allowances, and a restart forgets the count. It slows a runaway script; it is not a spending cap.
- **Books live in one browser.** Clearing its storage removes them, and they do not sync between devices.

## Security and privacy

- The API key stays on the server. Browser code calls only this app's own routes.
- Books, positions, conversations and questions are kept in the browser's local storage, and photos in its IndexedDB. There is no account and no server database.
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
src/app/api/            the eight routes
src/app/dashboard/      the six pages
src/app/player/         the first player
src/components/dash/    dashboard components
src/fonts/pretendard/   the dashboard's typeface and its licence
public/sample/ma/       the sample book and its recordings
scripts/                voice catalog tools and the two live checks
tests/                  121 tests
```

## Command reference

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and server |
| `npm test` | All tests, no key needed |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `node scripts/no_spoilers.mjs <url>` | Ask Karuna the same question at lines 9 and 32 |
| `node scripts/remember.mjs <url>` | Get questions at lines 9 and 32, then answer one three ways |

## Tests

| File | Tests | Covers |
|---|---|---|
| `tests/quiz.test.ts` | 21 | Which questions are kept, and what the models are shown |
| `tests/routes.test.ts` | 14 | What `/api/quiz` and `/api/mark` accept and refuse |
| `tests/book.test.ts` | 12 | Lines, positions, recasting, what is sent with a question |
| `tests/recall.test.ts` | 12 | When a question comes back, and who may see it |
| `tests/limit.test.ts` | 7 | How much one visitor may use |
| `tests/remember.test.ts` | 7 | Hints, second tries, and questions leaving with their book |
| `tests/ear.test.ts` | 6 | Recordings from real browsers |
| `tests/split.test.ts` | 6 | Cutting a page without changing it |
| `tests/spoilers.test.ts` | 6 | Where the story is cut |
| `tests/catalog.test.ts` | 5 | The voice catalog and the sample book |
| `tests/script.test.ts` | 5 | Which language an answer is in |
| `tests/casting.test.ts` | 4 | One voice per role |
| `tests/director.test.ts` | 3 | Joining pieces into spoken lines |
| `tests/errors.test.ts` | 3 | Messages people can read |
| `tests/backup.test.ts` | 6 | Moving to a backup model when one is down |
| `tests/stage.test.ts` | 2 | First visits, and where a new photo goes |
| `tests/waveform.test.ts` | 2 | Loudness bars |
| **Total** | **121** | |

Tests that would call Sarvam replace the network with a stand-in, so they check Talkies' rules and not Sarvam's answers. The live checks are `scripts/no_spoilers.mjs` and `scripts/remember.mjs`.

## License

[MIT](LICENSE). The interface components in `src/components/ui` carry their own [MIT licence](src/components/ui/LICENSE), and the Pretendard typeface its [SIL Open Font License](src/fonts/pretendard/LICENSE.txt). The sample is Premchand's *माँ*, from a public-domain scan.
