<div align="center">

# TALKIES

### Bring any book. Hear it performed. Remember it.

**[Open the live app](https://talkies-ten.vercel.app)** · **[Watch the demo](https://youtu.be/T20PtM94ESo)** · **[Try it in two minutes](#try-it-in-two-minutes)** · **[How Sarvam is used](#where-sarvam-does-the-work)** · **[Run it](#run-it-yourself)** · **[How it works](docs/HOW-IT-WORKS.md)**

[![CI](https://github.com/subheeksh5599/talkies/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/subheeksh5599/talkies/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-146%20passing-2ecc71)](docs/TESTING.md)
![Sarvam products](https://img.shields.io/badge/Sarvam%20products-8-1f6feb)
![Languages](https://img.shields.io/badge/languages-10%20Indian%20%2B%20English-1f6feb)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

</div>

**Talkies is for people who follow a story better by ear than in print, and who forget it a week later.**

Add a whole PDF or EPUB, photograph a page, or pick a free classic. A narrator starts reading, and when Karuna speaks, a different person speaks. Lost the thread? Stop and ask her. She knows only what you have heard, so she can't spoil the ending. Then she asks *you* what happened, and what you miss comes back until you remember it.

[![Watch the demo: a 1946 page performed line by line, with the scan beside it](docs/media/demo.webp)](https://youtu.be/T20PtM94ESo)

**[Watch the demo on YouTube](https://youtu.be/T20PtM94ESo)** (2:30, with sound). Filmed on the live site: a performed scene, the same question asked twice, a question asked back, and a new page going from scan to voice in 9 seconds. Some waiting and typing is cut, but not from the new page.

## At a glance

| Question | Answer | Check it |
|---|---|---|
| Does it work? | Yes, start to finish, on any book, with no account | [Two-minute tour](#try-it-in-two-minutes) |
| Is Sarvam at the heart of it? | Eight Sarvam products do the work, from reading the page to asking you about it | [Each call, by line of code](#where-sarvam-does-the-work) |
| Who does it help? | People with a book on the shelf and no audiobook of it, and people who forget what they read | [Why it helps](#why-it-helps-you-read-more-and-remember-it) |
| What is new? | Characters who can't spoil the story, because the rest of it is never sent to them | [Ask the same question twice](#try-it-in-two-minutes) |
| Is it finished? | Phone and desktop, 11 languages, 146 tests, a backup when a model is down | [Tests](docs/TESTING.md) and [limits](#limits) |

## Try it in two minutes

No account and nothing to install. The first page is Premchand's *माँ*, read from a scan of a 1946 print.

1. **Hear it.** Open **[the live app](https://talkies-ten.vercel.app/dashboard)** and press **Hear a scene**. Karuna whispers a thought, the narrator takes over, and Aditya calls out to her.
2. **Ask.** Press **Stop here and ask someone**. Set the slider to line 9 and ask Karuna *"What did the doctors say?"* Then set it to line 32 and ask again.
3. **Remember.** Back on **Perform**, click line 32. Open **Remember**, press **Ask me**, and answer in your own words, out loud or typed.
4. **Keep a thought.** Open **Notes**, press the microphone and say what you think, ums and all. It comes back as a clean sentence, beside the line you stopped at.
5. **Bring your own book.** Open **Library**. Choose a PDF, EPUB, text file or photos, search for a free book by title, or press a cover. Say where to start, and it plays from there.

Step 2 looks like this. It is the same question to the same person, at two points in the story:

![At line 9 Karuna says she does not know yet. At line 32 she says the doctors have given up hope.](docs/media/no-spoilers.webp)

At line 9 nobody has told her. By line 32 Aditya has.

## Any book, start to finish

![The library: add your own book, search for a free one, or start with a classic in any of 11 languages](docs/media/library.webp)

- **Your own:** a PDF of any length, scanned or not, an EPUB, a text file, pasted text, or a stack of photos.
- **Free ones:** search Wikisource, a library of public-domain and freely licensed books, in all 11 languages. Twelve classics are one press away, from *ईदगाह* and *কাবুলিওয়ালা* to *பொன்னியின் செல்வன்*.
- **It keeps going.** While you hear one page, the next is read, directed and cast, so the story runs on across pages and chapters. Everyone keeps their voice.
- **It fits how you listen.** Carry on where you stopped, skip ahead to a page, or change the speed. On a keyboard, space plays and the arrow keys move a line. On browsers that support it, headphone and lock-screen buttons work too.

I tested it with a 318-page scan of Premchand's *Mansarovar*. Started at page 40, it was speaking in 14 seconds on the live site and 8 on my own machine, and page 41 was ready before page 40 ended.

## Why it helps you read more, and remember it

| What stops people | What Talkies does |
|---|---|
| Print is slow or tiring, and the book on the shelf has no audiobook | Performs the book you already have, and follows along line by line |
| You lose track of who is speaking | Gives each character one voice, and keeps it on every page |
| You put the book down and lose the thread | **Previously on** sums up only what you have heard |
| You are confused, but looking it up spoils it | Lets you ask a character, who doesn't know the ending either |
| You understand the language but can't read its script | Reads it aloud, in the book's language or ten others |
| You have a thought and lose it | Writes down what you say, next to the line that made you think it |
| You finish it and forget it | Has the characters ask you about it, and ask again later |

The last row rests on a well-known result. In [a 2006 study](https://pubmed.ncbi.nlm.nih.gov/16507066/), students who recalled a passage from memory remembered 56% of it a week later. Those who read it a second time remembered 42%.

So Talkies doesn't show you a summary to reread. It asks. A right answer rests for ten minutes, then 1, 3, 7 and 21 days. A miss plays you the line just before the answer and gives you a second try. The study was on students and short passages; I have not measured the effect in Talkies itself.

![Karuna asks a question about the story, and replies to the listener's answer in her own voice](docs/media/remember.webp)

**Notes** keeps your side of the story. Here the reader said *"um, I think Karuna, no wait, I think Aditya is uh hiding how ill he really is from Karuna."*

![The note reads: I think Aditya is hiding how ill he really is from Karuna. It sits under the line it was made at, with the exact words one click away.](docs/media/notes.webp)

## What is new here

AI narration exists, and so do chats with book characters. Talkies does three things differently:

- **It takes the book you have.** A scan or a photo of a printed page is enough, so it reaches old books that were never recorded.
- **It speaks the author's words.** The model only labels numbered pieces of the page with a speaker and a mood. It never writes the script, so in the book's own language it can't drop, soften or invent a sentence. A test checks that not one letter of the page changes.
- **Characters live at your line.** The story is cut where you stopped *before* anything is sent to the model. "No spoilers" isn't a request in a prompt. The later lines are simply not there.

And the conversation runs both ways: you question the characters, then they question you.

## Where Sarvam does the work

Every step from photo to memory runs on Sarvam. Without it, only the saved sample page would play.

| Step | Sarvam product | What it does here | The call |
|---|---|---|---|
| Read | **Document AI** | Turns a scan or photo of an old print into paragraphs in reading order | [reader.ts:18](src/lib/reader.ts#L18) |
| Direct | **Token Factory** | Labels every piece with a speaker and one of 11 moods | [director.ts:47](src/lib/director.ts#L47) |
| Cast | **Prism** | Ranks the voices for each new character. The best one nobody else has wins | [casting.ts:40](src/lib/casting.ts#L40) |
| Perform | **Bulbul v4 Flash** | Speaks each line, with pace, pitch and loudness set by the mood | [voice.ts:25](src/lib/voice.ts#L25) |
| Listen | **Saaras v4** | Hears your question or answer, primed with the characters' names | [ear.ts:23](src/lib/ear.ts#L23) |
| Answer | **Sarvam 105B** | Speaks as the character, replies to your answers and writes the recap | [character.ts:95](src/lib/character.ts#L95) |
| Remember | **Token Factory** | Writes questions from what you have heard, and marks answers on meaning | [quiz.ts:102](src/lib/quiz.ts#L102) |
| Note | **Dictate** | Turns a spoken thought into the sentence you meant, with the characters' names spelled as in the book | [dictate.ts:19](src/lib/dictate.ts#L19) |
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
| How fast is a spoken note written? | Under 1 s on my machine, 2 to 3 s on the live site |

These are my own runs, on one page and with a local server. I wrote the test answers myself and tuned the prompts along the way. The method is in [How it works](docs/HOW-IT-WORKS.md#what-was-measured).

You can repeat the no-spoilers check against the live app:

```
$ node scripts/no_spoilers.mjs https://talkies-ten.vercel.app
Question to Karuna: What did the doctors say?
Stopped at line 9: I do not know yet.
Stopped at line 32: He told me that the doctors have given up and there is no hope left for him.
```

## Run it yourself

You need Node 22.12 or newer and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
git clone https://github.com/subheeksh5599/talkies
cd talkies
npm install
cp .env.example .env.local      # put your key in SARVAM_API_KEY
npm run dev                     # http://localhost:3000
```

Open [localhost:3000/dashboard](http://localhost:3000/dashboard) and press **Hear a scene**. The first page is a saved recording, so it plays even before you add a key. Everything else calls Sarvam live.

`npm test` runs all 146 tests and needs no key.

<details>
<summary><b>Optional settings</b></summary>

| Variable | Meaning |
|---|---|
| `DIRECTOR_MODEL` | The model that labels speakers, writes questions and judges answers. Default `deepseekv4.1-flash-1017-interactive`. If it is down, `gemma4` and then `deepseekv4.1-flash-1214` take over |
| `LIMIT_READ` | Scanned pages and photos one visitor may have read in ten minutes. Default 20 |
| `LIMIT_SPEAK` | Lines one visitor may have spoken in ten minutes. Default 400, about twelve pages |
| `LIMIT_THINK` | Everything else in ten minutes: directing, translating, recaps, questions, answers. Default 100 |

Setting a limit to 0 turns it off.

</details>

## How it fits together

```mermaid
flowchart LR
  photo["Scan or photo"] --> read["Read<br/>Document AI"] --> cut["Cut into pieces<br/>plain code"] --> direct["Direct<br/>Token Factory"] --> cast["Cast<br/>Prism"] --> perform["Perform<br/>Bulbul"]
  text["EPUB, text or a free book"] --> cut
  perform -->|"next page"| cut
  perform --> stop["You stop at a line"]
  stop --> ask["You ask them<br/>Saaras, Sarvam 105B, Bulbul"]
  stop --> quiz["They ask you<br/>Token Factory, Saaras, Sarvam 105B, Bulbul"]
  stop --> note["You keep a thought<br/>Dictate"]
  quiz -->|"later"| quiz
```

Next.js and TypeScript. The API key stays on the server, and your books stay in your browser. There is no account and no database.

## Limits

- A sentence that runs over two printed pages is spoken as two lines.
- Every PDF is read by sight, page by page, because the letters stored inside Indian-language PDFs are often wrong. Copy-protected books can't be opened.
- You can skip ahead when the length of a book is known, but the pages passed over are left out. Land in the middle of a conversation, and the narrator reads lines whose speaker isn't clear yet.
- Bengali, Gujarati and Malayalam have few voices of their own, so they borrow Hindi and English ones.
- Translation can slip on words that are also names, and a vague answer is sometimes marked too kindly or too strictly.
- Questions wait in the app, with a count in the sidebar. Nothing calls you back once it is closed.
- Books live in one browser and don't sync. The limit on use per visitor is best effort, not a spending cap.

## Read further

| Document | What is in it |
|---|---|
| [How it works](docs/HOW-IT-WORKS.md) | Architecture, each step, which file and test keep each promise, and the bugs that taught me something |
| [Testing](docs/TESTING.md) | All 146 tests by file, what can go wrong, and the live checks |
| [API](docs/API.md) | The nine routes, their fields and errors |

## License

[MIT](LICENSE). The interface components in `src/components/ui` carry their own [MIT licence](src/components/ui/LICENSE), and the Pretendard typeface its [SIL Open Font License](src/fonts/pretendard/LICENSE.txt). The sample is Premchand's *माँ*, from a [public-domain scan](https://archive.org/details/in.ernet.dli.2015.539223).
