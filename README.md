<div align="center">

# TALKIES

### Photograph a page of any book. Hear it performed. Remember it.

**[Open the live app](https://talkies-ten.vercel.app/dashboard)** · **[Try it in two minutes](#try-it-in-two-minutes)** · **[How Sarvam is used](#where-sarvam-does-the-work)** · **[Run it](#run-it-yourself)** · **[How it works](docs/HOW-IT-WORKS.md)**

[![CI](https://github.com/subheeksh5599/talkies/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/subheeksh5599/talkies/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-121%20passing-2ecc71)](docs/TESTING.md)
![Sarvam products](https://img.shields.io/badge/Sarvam%20products-7-1f6feb)
![Languages](https://img.shields.io/badge/languages-10%20Indian%20%2B%20English-1f6feb)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

</div>

**Talkies is for people who follow a story better by ear than in print, and who forget it a week later.**

Point your phone at a page. A narrator starts reading, and when Karuna speaks, a different person speaks. Lost the thread? Stop and ask her. She knows only what you have heard, so she can't spoil the ending. Then she asks *you* what happened, and what you miss comes back until you remember it.

[![A page of Premchand performed line by line, showing who is speaking and in what mood](docs/media/perform.webp)](https://talkies-ten.vercel.app/dashboard)

## Try it in two minutes

No account and nothing to install. The first page is Premchand's *माँ*, read from a scan of a 1946 print.

1. **Hear it.** Open **[the live app](https://talkies-ten.vercel.app/dashboard)** and press **Hear a scene**. Karuna whispers a thought, the narrator takes over, and Aditya calls out to her.
2. **Ask.** Press **Stop here and ask someone**. Set the slider to line 9 and ask Karuna *"What did the doctors say?"* Then set it to line 32 and ask again.
3. **Remember.** Back on **Perform**, click line 32. Open **Remember**, press **Ask me**, and answer in your own words, out loud or typed.
4. **Use a new page.** Press **Add a page**, then **Try the next sample page**, or photograph a page of your own book. It is read, cast and performed while you watch.

Step 2 looks like this. It is the same question to the same person, at two points in the story:

![At line 9 Karuna says she does not know yet. At line 32 she says the doctors have given up hope.](docs/media/no-spoilers.webp)

At line 9 nobody has told her. By line 32 Aditya has.

## Why it helps you read more, and remember it

| What stops people | What Talkies does |
|---|---|
| Print is slow or tiring, and the book on the shelf has no audiobook | Performs the page in front of you, and follows along line by line |
| You lose track of who is speaking | Gives each character one voice, and keeps it on every page |
| You put the book down and lose the thread | **Previously on** sums up only what you have heard |
| You are confused, but looking it up spoils it | Lets you ask a character, who doesn't know the ending either |
| You understand the language but can't read its script | Reads it aloud, in the book's language or ten others |
| You finish it and forget it | Has the characters ask you about it, and ask again later |

The last row rests on a well-known result. In [a 2006 study](https://pubmed.ncbi.nlm.nih.gov/16507066/), students who recalled a passage from memory remembered 56% of it a week later. Those who read it a second time remembered 42%.

So Talkies doesn't show you a summary to reread. It asks. A right answer rests for ten minutes, then 1, 3, 7 and 21 days. A miss plays you the line just before the answer and gives you a second try. The study was on students and short passages; I have not measured the effect in Talkies itself.

![Karuna asks a question about the story, and replies to the listener's answer in her own voice](docs/media/remember.webp)

## What is new here

AI narration exists, and so do chats with book characters. Talkies does three things differently:

- **It starts from paper.** A photo of a printed page is enough, so it reaches old books that were never recorded.
- **It speaks the author's words.** The model only labels numbered pieces of the page with a speaker and a mood. It never writes the script, so in the book's own language it can't drop, soften or invent a sentence. A test checks that not one letter of the page changes.
- **Characters live at your line.** The story is cut where you stopped *before* anything is sent to the model. "No spoilers" isn't a request in a prompt. The later lines are simply not there.

And the conversation runs both ways: you question the characters, then they question you.

## Where Sarvam does the work

Every step from photo to memory runs on Sarvam. Without it, only the saved sample page would play.

| Step | Sarvam product | What it does here | The call |
|---|---|---|---|
| Read | **Document AI** | Turns a photo of an old print into paragraphs in reading order | [reader.ts:18](src/lib/reader.ts#L18) |
| Direct | **Token Factory** | Labels every piece with a speaker and one of 11 moods | [director.ts:47](src/lib/director.ts#L47) |
| Cast | **Prism** | Ranks the voices for each new character. The best one nobody else has wins | [casting.ts:40](src/lib/casting.ts#L40) |
| Perform | **Bulbul v4 Flash** | Speaks each line, with pace, pitch and loudness set by the mood | [voice.ts:25](src/lib/voice.ts#L25) |
| Listen | **Saaras v4** | Hears your question or answer, primed with the characters' names | [ear.ts:23](src/lib/ear.ts#L23) |
| Answer | **Sarvam 105B** | Speaks as the character, replies to your answers and writes the recap | [character.ts:95](src/lib/character.ts#L95) |
| Remember | **Token Factory** | Writes questions from what you have heard, and marks answers on meaning | [quiz.ts:102](src/lib/quiz.ts#L102) |
| Translate | **Mayura** | Lets you hear a Hindi page in Tamil, Bengali and eight more languages | [reader.ts:71](src/lib/reader.ts#L71) |

Two details that took real work:

- **The voices were measured, not guessed.** I had 261 Bulbul voices each speak a line and measured their pitch. Casting uses the 220 whose name and pitch agree, so a man's role doesn't come out in a woman's voice.
- **A model can go down without stopping the show.** Directing, questions, marking, replies and recaps each move to a second model by themselves. The model that labels speakers did go down during the build, and a new page still went through on the backup.

**Languages:** Hindi, Bengali, Tamil, Telugu, Marathi, Kannada, Malayalam, Gujarati, Punjabi and Odia, plus English.

## What I measured

| Question | Result |
|---|---|
| How soon does a new page start? | First line about 6 s after sending the photo |
| Are the speakers right? | Every line of the 47-piece sample page, including dialogue that names nobody |
| Do characters stay inside the story? | 30 of 30 live runs in English, Hindi and Tamil: unknown at line 9, known at line 32 |
| Is a free-form answer marked fairly? | 57 of 58 marks correct in English, Hindi and Tamil |
| How fast does a character answer? | 1.3 s from spoken question to spoken reply |

These are my own runs, on one page and with a local server. I wrote the test answers myself and tuned the prompts along the way. The method is in [How it works](docs/HOW-IT-WORKS.md#what-was-measured).

You can repeat the no-spoilers check against the live app:

```
$ node scripts/no_spoilers.mjs https://talkies-ten.vercel.app
Question to Karuna: What did the doctors say?
Stopped at line 9: I do not know yet.
Stopped at line 32: He told me that the doctors have given up and there is no hope left for him.
```
