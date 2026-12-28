# Testing Talkies

What the tests cover, and two live checks you can run yourself. The short version is in the [README](../README.md).

## ▶ See it in one command

After `npm install`, this runs without a key:

```
$ npm test
 RUN  v5.1.2 /Users/subheeksh/talkies
 Test Files  20 passed (20)
      Tests  146 passed (146)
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

## Tests

| File | Tests | Covers |
|---|---|---|
| `tests/quiz.test.ts` | 21 | Which questions are kept, and what the models are shown |
| `tests/routes.test.ts` | 14 | What `/api/quiz` and `/api/mark` accept and refuse |
| `tests/book.test.ts` | 17 | Lines, positions, skipping ahead, recasting, what is sent with a question |
| `tests/recall.test.ts` | 12 | When a question comes back, and who may see it |
| `tests/limit.test.ts` | 7 | How much one visitor may use |
| `tests/notes.test.ts` | 7 | Spoken and typed notes, silence, undo, and their order |
| `tests/remember.test.ts` | 7 | Hints, second tries, and questions leaving with their book |
| `tests/ear.test.ts` | 6 | Recordings from real browsers |
| `tests/split.test.ts` | 8 | Cutting a page without changing it, and keeping quotations whole |
| `tests/pages.test.ts` | 4 | Cutting a whole book into pages |
| `tests/content.test.ts` | 6 | Opening files, chapters, and what the next page is |
| `tests/spoilers.test.ts` | 6 | Where the story is cut |
| `tests/catalog.test.ts` | 5 | The voice catalog and the sample book |
| `tests/script.test.ts` | 5 | Which language an answer is in |
| `tests/casting.test.ts` | 4 | One voice per role |
| `tests/director.test.ts` | 3 | Joining pieces into spoken lines |
| `tests/errors.test.ts` | 3 | Messages people can read |
| `tests/backup.test.ts` | 6 | Moving to a backup model when one is down |
| `tests/stage.test.ts` | 3 | First visits, reading speed, and where a new photo goes |
| `tests/waveform.test.ts` | 2 | Loudness bars |
| **Total** | **146** | |

Tests that would call Sarvam replace the network with a stand-in, so they check Talkies' rules and not Sarvam's answers. The live checks are `scripts/no_spoilers.mjs` and `scripts/remember.mjs`.

## What's real — the status table

| Item | Status | Proof |
|---|---|---|
| Photo to performed page | Working | `src/app/api/read/route.ts`, `src/app/api/direct/route.ts` |
| Same voices across pages | Working | `tests/casting.test.ts` |
| Spoken and typed questions | Working | `src/app/api/ask/route.ts`, `tests/ear.test.ts` |
| Listening in 10 Indian languages and English | Working | `src/app/api/translate/route.ts` |
| Recap | Working | `src/lib/recap.ts` |
| Remember: questions, spoken answers, a second try, return dates | Working | `src/lib/quiz.ts`, `tests/remember.test.ts` |
| Spoken notes, written up and kept by line | Working | `src/lib/dictate.ts`, `tests/notes.test.ts` |
| Usage limit on every paid route | Working, best effort | `src/lib/limit.ts`, `tests/limit.test.ts` |
| Hand-picked voices, with undo | Working | `src/components/dash/cast.tsx`, `tests/book.test.ts` |
| Sample page 1 | A saved performance | `public/sample/ma/`, recorded 25 Dec 2026; page 2 runs live |
| Dashboard on the hosted link | Working | [talkies-ten.vercel.app/dashboard](https://talkies-ten.vercel.app/dashboard) |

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
