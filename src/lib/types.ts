// Shared types between the API routes and the browser.

export type Lang =
  | "hi-IN" | "en-IN" | "bn-IN" | "gu-IN" | "kn-IN" | "ml-IN" | "mr-IN" | "od-IN" | "pa-IN" | "ta-IN" | "te-IN";

export const LANGS: { code: Lang; name: string; native: string }[] = [
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "en-IN", name: "English", native: "English" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം" },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી" },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ" },
];

export const EMOTIONS = [
  "calm", "warm", "tender", "joy", "excited", "sad", "fear", "anger", "menace", "whisper", "pain",
] as const;
export type Emotion = (typeof EMOTIONS)[number];

export type CastMember = {
  id: string;
  name: string;
  gender: "male" | "female";
  age: "child" | "young" | "adult" | "old";
  traits: string;
  /** Voice per listening language, chosen by Prism. */
  voices: Partial<Record<Lang, Voice>>;
};

export type Segment = {
  speaker: string; // "narrator" or a cast id
  emotion: Emotion;
  text: string; // exact words from the page (or their translation)
  audio?: string; // saved performance (sample book only)
};

export type Page = {
  id: string;
  text: string; // OCR text, paragraphs joined with blank lines
  chapter?: string;
  no?: number; // its place in the whole book, when the listener did not begin at the first page
  skipped?: boolean; // the listener passed over the pages before this one
  segments: Segment[];
  translated?: Partial<Record<Lang, string[]>>; // segment texts per listening language
  addedAt: number;
  image?: string;
  timings?: { readMs?: number; directMs?: number; castMs?: number };
};

export type Voice = { voice: string; confidence: number; pitch: number; manual?: boolean /* picked by the listener, not Prism */ };

export type Book = {
  id: string;
  title: string;
  lang: Lang; // language printed in the book
  narrator: Partial<Record<Lang, Voice>>;
  cast: CastMember[];
  pages: Page[];
  source?: string;
  recorded?: { at: string; director: string };
  touched?: boolean; // the sample book, once the listener has changed it
  rest?: { next: number; total?: number; skipped?: boolean }; // pages of a whole book still to be performed; the pages themselves are kept in IndexedDB
  nextImage?: string; // sample book: the following page, performed live on request
};
