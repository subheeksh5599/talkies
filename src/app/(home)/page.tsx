import { BookOpen, Check, ChevronRight, Headphones, KeyRound, MessageCircle, Mic, Play, Volume2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import PlayLine from "@/components/home/play-line";
import { LANGS } from "@/lib/types";
import app from "../../../public/home/app.webp";
import appPhone from "../../../public/home/app-phone.webp";
import book from "../../../public/sample/ma/book.json";

const REPO = "https://github.com/subheeksh5599/talkies";
const SCAN = "https://archive.org/details/in.ernet.dli.2015.539223";

const INDIAN = LANGS.filter((l) => l.code !== "en-IN");
const ROLES: Record<string, { name: string; letter: string }> = {
  narrator: { name: "Narrator", letter: "न" },
  karuna: { name: "Karuna", letter: "क" },
  aditya: { name: "Aditya", letter: "आ" },
};
const MOODS: Record<string, string> = { fear: "afraid", pain: "in pain" };

/** A line of the sample page by its number, exactly as the app performs it. */
function line(n: number) {
  const s = book.pages[0].segments[n - 1];
  return { n, text: s.text, audio: s.audio, who: s.speaker, ...ROLES[s.speaker], mood: MOODS[s.emotion] ?? s.emotion };
}

function Mark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-mark">
      <rect x="1.2" y="1.2" width="21.6" height="21.6" rx="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
      {[7.5, 16.5].flatMap((x) => [7.5, 16.5].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" fill="currentColor" />))}
    </svg>
  );
}

const Face = ({ who }: { who: string }) => <span className="h-face" data-who={who} aria-hidden="true">{ROLES[who].letter}</span>;

const Bars = ({ heights }: { heights: number[] }) => (
  <span className="h-bars" aria-hidden="true">
    {heights.map((h, i) => <i key={i} style={{ height: `${h}%`, animationDelay: `${((i * 7) % 11) * 0.09}s` }} />)}
  </span>
);

function Card({ title, children, art }: { title: string; children: React.ReactNode; art: React.ReactNode }) {
  return (
    <article className="h-card">
      <div className="h-art">{art}</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

function Section({ id, children, className = "" }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className="h-section">
      <div className={`h-column ${className}`}>{children}</div>
    </section>
  );
}

const TIMES = [
  { what: "First line on air", s: 6.0 },
  { what: "Reading the photo", s: 3.5 },
  { what: "Directing 32 lines", s: 1.4 },
  { what: "Casting 3 voices", s: 0.3 },
];

const FOOT: { title: string; links: [string, string][] }[] = [
  { title: "Product", links: [["Read a page", "/dashboard"], ["Ask a character", "/dashboard/ask"], ["Remember", "/dashboard/remember"], ["Cast", "/dashboard/cast"], ["Privacy", "#privacy"]] },
  { title: "Languages", links: [["Eleven languages", "#languages"], ["Voices", "/dashboard/voices"]] },
  { title: "Resources", links: [["GitHub", REPO], ["How it works", `${REPO}/blob/main/docs/HOW-IT-WORKS.md`], ["API", `${REPO}/blob/main/docs/API.md`], ["Tests", `${REPO}/blob/main/docs/TESTING.md`]] },
  { title: "Book", links: [["Add your own", "/dashboard/library"], ["Free classics", "/dashboard/library"], ["The sample page", "/dashboard"], ["The 1946 scan", SCAN], ["Library", "/dashboard/library"]] },
  { title: "Self-host", links: [["Run it yourself", `${REPO}#run-it-yourself`], ["Limits", `${REPO}#limits`], ["Issues", `${REPO}/issues`]] },
];

const Go = ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) =>
  href.startsWith("/") ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;

export default function Home() {
  const quote = line(31);
  return (
    <div className="home">
      <header className="h-top">
        <div className="h-bar">
          <Link href="/" className="h-brand"><Mark />Talkies</Link>
          <nav aria-label="Main">
            <a href="#product">Product</a>
            <a href="#languages">Languages</a>
            <a href="#ask">Ask</a>
            <a href={REPO}>GitHub</a>
          </nav>
          <Link href="/dashboard/library" className="h-pill h-small">Open</Link>
        </div>
      </header>

      <main>
        <div className="h-hero">
          <div className="h-sky" aria-hidden="true" />
          <h1>Photograph a page of any book.<br />Hear it performed.</h1>
          <Link href="/dashboard/library" className="h-pill">Open Talkies</Link>
          <div className="h-window">
            <div className="h-chrome" aria-hidden="true"><i /><i /><i /><span>talkies-ten.vercel.app</span></div>
            <Image src={app} alt="The Talkies dashboard: a page of माँ as a script, with who speaks each line and in what mood" priority sizes="(max-width: 1340px) 94vw, 1260px" className="h-wide" />
            <Image src={appPhone} alt="The Talkies script on a phone, stopped at Karuna's line" priority sizes="94vw" className="h-narrow" />
          </div>
        </div>

        <Section className="h-reads">
          <h2>Reads books in</h2>
          <ul>{INDIAN.map((l) => <li key={l.code} lang={l.code}>{l.native}</li>)}</ul>
        </Section>

        <Section id="product" className="h-soft">
          <h2 className="h-title h-mid">Any printed page.<br />Nothing to type.</h2>
          <div className="h-keys" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <div key={row}>
                {Array.from({ length: 8 }, (_, i) => {
                  const middle = row === 1 && (i === 3 || i === 4);
                  const l = LANGS[(row * 8 + i + (row === 1 && i > 4 ? 9 : 0)) % LANGS.length];
                  return <span key={i} data-key={middle ? (i === 3 ? "mark" : "book") : undefined} lang={l.code} style={{ animationDelay: `${((row * 5 + i * 3) % 9) * 0.6}s` }}>{middle ? (i === 3 ? <Mark /> : "माँ") : l.native}</span>;
                })}
              </div>
            ))}
          </div>
          <p className="h-lead h-mid">Point your phone at a page, or add a whole PDF or EPUB. Talkies works out who says every line, and gives each character a voice of their own.</p>

          <div className="h-cards">
            <Card title="Reading" art={
              <div className="h-scan">
                <span className="h-bubble">Read page 43 of माँ</span>
                {/* the real scan the sample book was read from */}
                <Image src="/sample/ma/p43.jpg" alt="Page 43 of a 1946 print of Premchand's stories" width={1000} height={1475} sizes="380px" />
                <i className="h-beam" />
              </div>
            }>Old prints, Devanagari and ten other scripts come back as clean paragraphs in reading order.</Card>
            <Card title="Directing" art={
              <div className="h-sheet">
                <span className="h-bubble">Who says each line, and how do they feel?</span>
                <ul>{[5, 6, 7, 9].map(line).map((l) => <li key={l.n}><Face who={l.who} /><span><b>{l.name}<em>{l.mood}</em></b><q lang="hi">{l.text}</q></span></li>)}</ul>
              </div>
            }>Every line gets a speaker and a mood. The model only labels lines, so no word of the book changes.</Card>
            <Card title="Script view" art={
              <div className="h-sheet h-table">
                <span className="h-bubble">Turn this page into a script</span>
                <table><thead><tr><th>Line</th><th>Speaker</th><th>Text</th></tr></thead>
                  <tbody>{[12, 13, 14, 15, 16, 17].map(line).map((l) => <tr key={l.n}><td>{l.n}</td><td data-who={l.who}>{l.name}</td><td lang="hi">{l.text}</td></tr>)}</tbody></table>
              </div>
            }>See the page as a script: who speaks each line, in what mood, and what comes next.</Card>
          </div>
        </Section>

        <Section>
          <div className="h-speed">
            <div>
              <h2 className="h-sub">Fast enough<br />to feel live.</h2>
              <p>Measured end to end with real calls, for one page of a 1946 print, on a local server.</p>
              <a className="h-link" href={`${REPO}#what-i-measured`}>See the numbers</a>
            </div>
            <figure>
              <figcaption>Page 43</figcaption>
              <dl>{TIMES.map((t) => <div key={t.what}><i style={{ width: `${(t.s / 6) * 68}%` }} /><dt>{t.what}</dt><dd>{t.s.toFixed(1)} s</dd></div>)}</dl>
            </figure>
          </div>
          <div className="h-duo">
            <blockquote>
              <strong>Premchand <span>1946</span></strong>
              <p lang="hi">“{quote.text}”</p>
              <footer><b>{quote.name}</b>माँ, line {quote.n}</footer>
            </blockquote>
            <PlayLine src={quote.audio} label="Aditya say line 31" className="h-voice">
              <Bars heights={[20, 44, 78, 36, 66, 100, 58, 30, 62, 40, 22]} />
              <span lang="hi" className="h-name">आदित्य</span>
              <small>Ratan, a late-night voice. Press to hear him</small>
            </PlayLine>
          </div>
        </Section>

        <Section id="ask">
          <h2 className="h-title">Pause anywhere.<br />Ask a character.</h2>
          <p className="h-lead">Ask out loud in any of 11 languages. They answer in their own voice, knowing only what you have heard so far.</p>
          <div className="h-cards">
            <Card title="No spoilers" art={
              <ol className="h-sheet h-cut">{[7, 8, 9, 10, 11, 12].map(line).map((l) => <li key={l.n} data-later={l.n > 9 || undefined}><span>{l.n}</span><q lang="hi">{l.text}</q></li>)}<li className="h-stop" aria-hidden="true">You stopped here</li></ol>
            }>The story is cut at the line you stopped on before the model sees it.</Card>
            <Card title="Ask in your language" art={<div className="h-tiles">{["hi-IN", "bn-IN", "ta-IN"].map((c) => <span key={c} lang={c}>{LANGS.find((l) => l.code === c)?.native}</span>)}</div>}>
              Speak Hindi, Tamil, English or eight more. The book’s names are recognised.
            </Card>
            <Card title="Then they ask you" art={
              <div className="h-sheet h-quiz">
                <p><Face who="aditya" /><span><b>Aditya asks</b>What illness did I admit to Karuna?</span></p>
                <p className="h-you">you had TB</p>
                <p className="h-right"><Check aria-hidden="true" />Remembered. Asked again in 10 minutes</p>
              </div>
            }>Answer in your own words. A miss gets a hint, a second try, and comes back later.</Card>
          </div>
        </Section>

        <section className="h-section">
          <div className="h-column h-split">
            <div>
              <h2 className="h-sub">Ask Karuna, <span>she only knows what you have heard.</span></h2>
              <p>Asked at line 9 what the doctors said, she doesn’t know. Asked at the end of the page, she does.</p>
              <Link href="/dashboard/ask" className="h-link">Ask her yourself</Link>
            </div>
            <div className="h-lilac">
              <p className="h-said">What did the doctors say?</p>
              <div className="h-answers">
                <p><Face who="karuna" /><span><b>Karuna<em>at line 9</em></b>I do not know yet.</span></p>
                <p><Face who="karuna" /><span><b>Karuna<em>at line 32</em></b>He told me that the doctors have given up and there is no hope left for him.</span></p>
              </div>
            </div>
          </div>
        </section>

        <Section id="languages">
          <h2 className="h-title">Read it in Hindi.<br />Hear it in Tamil.</h2>
          <p className="h-lead">Every line is translated and every role is recast from that language’s voices.</p>
          <div className="h-cards">
            <Card title="Eleven languages." art={<div className="h-orbit">{["ta-IN", "te-IN", "pa-IN", "ml-IN", "od-IN"].map((c, i) => <span key={c} lang={c} data-i={i}>{LANGS.find((l) => l.code === c)?.native}</span>)}<span data-i="5"><Mic aria-hidden="true" /></span><span data-i="6"><Mark /></span></div>}>
              Hindi, Bengali, Tamil, Telugu, Marathi, Kannada, Malayalam, Gujarati, Punjabi, Odia and English.
            </Card>
            <Card title="The same voice on every page." art={
              <div className="h-pages">{[43, 44].map((p) => <div key={p}><small>Page {p}</small>{Object.keys(ROLES).map((who) => <span key={who}><Face who={who} />{ROLES[who].name}</span>)}</div>)}</div>
            }>The cast is kept per book, so “the boy”, a nickname or “he” still maps to the same person.</Card>
            <Card title="Previously on…" art={
              <div className="h-chat"><p><b>You</b>I put माँ down last week. Where did we stop?</p><p><Mark /><span><b>Talkies</b>Previously on माँ…</span></p></div>
            }>Pick a book up a week later. The narrator reads a short recap of what you have heard.</Card>
          </div>
          <div className="h-troupe">
            <div className="h-trio">
              {[1, 5, 7].map(line).map((l) => (
                <PlayLine key={l.n} src={l.audio} label={`${l.name}, line ${l.n}`} className={`h-player h-${l.who}`}>
                  <span lang="hi" className="h-letter">{l.letter}</span><Bars heights={[45, 80, 100, 65, 40]} /><small>{l.name}</small>
                </PlayLine>
              ))}
            </div>
            <h2 className="h-sub">A cast for every book.</h2>
            <p>Narrator, heroine, child, villain: each role gets its own voice from 220 measured voices. Press one to hear it.<small>Bengali, Gujarati and Malayalam borrow Hindi and English voices for now.</small></p>
          </div>
        </Section>

        <Section id="privacy">
          <p className="h-eyebrow">Privacy <ChevronRight aria-hidden="true" /></p>
          <h2 className="h-title h-mid">Your books stay with you.</h2>
          <p className="h-lead h-mid">Kept in your browser. No account, no database.</p>
          <div className="h-cards">
            <Card title="Books live in your browser" art={<div className="h-stack"><i /><i /><i><BookOpen aria-hidden="true" /></i></div>}>Pages, cast lists and reading positions are saved on your device. Pages and questions go to Sarvam only to be read, spoken and answered.</Card>
            <Card title="The key stays on the server" art={<div className="h-stack"><i /><i /><i><KeyRound aria-hidden="true" /></i></div>}>Every speech call is made server-side. The API key is never sent to the browser.</Card>
            <Card title="Run it yourself" art={<div className="h-ring">{[Mic, MessageCircle, Headphones, BookOpen, Volume2, Play].map((Icon, i) => <span key={i} data-i={i}><Icon aria-hidden="true" /></span>)}<Mark /></div>}>Clone the repo, add one API key and run it on your own machine.</Card>
          </div>
        </Section>

        <Section>
          <h2 className="sr">Lines from the sample page</h2>
          <div className="h-quotes">
            {[5, 17, 3, 14, 22, 10].map(line).map((l) => (
              <blockquote key={l.n}>
                <strong>Premchand <span>1946</span></strong>
                <p lang="hi">“{l.text}”</p>
                <footer><Face who={l.who} /><span><b>{l.name}</b>{l.mood}, line {l.n}</span><PlayLine src={l.audio} label={`${l.name}, line ${l.n}`} className="h-hear" /></footer>
              </blockquote>
            ))}
          </div>
        </Section>

        <section className="h-section">
          <div className="h-column h-close">
            <h2>Hear your first page tonight.</h2>
            <Link href="/dashboard/library" className="h-pill">Open Talkies</Link>
          </div>
        </section>
      </main>

      <footer className="h-foot">
        <div className="h-foot-links">
          {FOOT.map((c) => <div key={c.title}><h2>{c.title}</h2><ul>{c.links.map(([name, href]) => <li key={name}><Go href={href}>{name}</Go></li>)}</ul></div>)}
        </div>
        <p>© 2026 Talkies</p>
      </footer>
    </div>
  );
}
