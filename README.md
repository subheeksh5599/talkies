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
