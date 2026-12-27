// Books to begin with, one or more in every language. Only the names live here: the text comes from Wikisource when one is opened.

import type { Found } from "./find";

/** `start` is the chapter the story begins at, past prefaces and title pages. */
export type Starter = Found & { name: string; by: string; start?: string };

export const STARTERS: Starter[] = [
  { lang: "hi-IN", title: "मानसरोवर १/ईदगाह", name: "ईदगाह", by: "Premchand" },
  { lang: "en-IN", title: "Alice's Adventures in Wonderland (1866)", name: "Alice's Adventures in Wonderland", by: "Lewis Carroll" },
  { lang: "bn-IN", title: "গল্পগুচ্ছ (প্রথম খণ্ড)/কাবুলিওয়ালা", name: "কাবুলিওয়ালা", by: "Rabindranath Tagore" },
  { lang: "ta-IN", title: "பொன்னியின் செல்வன்", name: "பொன்னியின் செல்வன்", by: "Kalki", start: "புது வெள்ளம்/ஆடித்திருநாள்" },
  { lang: "te-IN", title: "కన్యాశుల్కము", name: "కన్యాశుల్కము", by: "Gurajada Apparao", start: "ప్రథమాంకము" },
  { lang: "mr-IN", title: "मनू बाबा", name: "मनू बाबा", by: "Sane Guruji" },
  { lang: "ml-IN", title: "ഇന്ദുലേഖ", name: "ഇന്ദുലേഖ", by: "O. Chandu Menon", start: "പ്രാരംഭം" },
  { lang: "gu-IN", title: "સૌરાષ્ટ્રની રસધાર ૧", name: "સૌરાષ્ટ્રની રસધાર", by: "Jhaverchand Meghani", start: "૧. રંગ છે રવાભાઈને" },
  { lang: "kn-IN", title: "ವಿಮೋಚನೆ", name: "ವಿಮೋಚನೆ", by: "Niranjana", start: "ಮಂಗಳವಾರ" },
  { lang: "pa-IN", title: "ਬਿਜੈ ਸਿੰਘ", name: "ਬਿਜੈ ਸਿੰਘ", by: "Bhai Vir Singh" },
  { lang: "od-IN", title: "ଗଳ୍ପସ୍ଵଳ୍ପ/ରେବତୀ", name: "ରେବତୀ", by: "Fakir Mohan Senapati" },
  { lang: "en-IN", title: "The Jungle Book (Century edition)", name: "The Jungle Book", by: "Rudyard Kipling", start: "Mowgli's Brothers" },
];
