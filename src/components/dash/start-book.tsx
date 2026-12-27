"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { pdfPage, type Draft } from "@/lib/content";
import { offer, startBook, useStage } from "@/lib/stage";
import { LANGS, type Lang } from "@/lib/types";

/** The page of a PDF or the photo the book would start on. */
function Preview({ draft, at }: { draft: Draft; at: number }) {
  const [got, setGot] = useState<{ at: number; url: string } | null>(null);
  const { content } = draft;
  useEffect(() => {
    if (content.kind === "text") return;
    let url = "";
    let live = true;
    const wait = setTimeout(async () => {
      const blob = content.kind === "pdf" ? await pdfPage(content.file, at, 700).catch(() => null) : content.files[at];
      if (!blob || !live) return;
      url = URL.createObjectURL(blob);
      setGot({ at, url });
    }, 150);
    return () => { live = false; clearTimeout(wait); if (url) URL.revokeObjectURL(url); };
  }, [content, at]);

  if (content.kind === "text") {
    const words = content.pages[at]?.paragraphs.join(" ");
    return words ? <div className="rounded-lg bg-muted p-3"><p className="line-clamp-4 font-script leading-relaxed">{words}</p></div> : null;
  }
  return (
    <div className="grid h-64 place-items-center overflow-hidden rounded-lg bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {got?.at === at ? <img src={got.url} alt={`Page ${at + 1}`} className="h-full object-contain" /> : <span className="text-muted-foreground" role="status">Opening page {at + 1}</span>}
    </div>
  );
}

function Setup({ draft }: { draft: Draft }) {
  const router = useRouter();
  const [title, setTitle] = useState(draft.title);
  const [lang, setLang] = useState<Lang | "">(draft.lang ?? "");
  const [at, setAt] = useState(draft.start ?? 0);
  const [typed, setTyped] = useState("1");
  const pictures = draft.content.kind !== "text";
  const paged = !draft.chapters && (draft.total ?? 1) > 1;
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); startBook(draft, at, title, lang || null); router.push("/dashboard"); }}>
      <label className="grid gap-1.5 font-medium">Title<Input value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5 font-medium">Language of the book
          <NativeSelect className="w-full font-normal" value={lang} onChange={(e) => setLang(e.target.value as Lang | "")}>
            {pictures && <NativeSelectOption value="">Find out from the page</NativeSelectOption>}
            {LANGS.map((l) => <NativeSelectOption key={l.code} value={l.code}>{l.name}</NativeSelectOption>)}
          </NativeSelect>
        </label>
        {draft.chapters && (
          <label className="grid min-w-0 gap-1.5 font-medium">Start at
            <NativeSelect className="w-full font-normal" value={at} onChange={(e) => setAt(Number(e.target.value))}>
              {draft.chapters.map((c) => <NativeSelectOption key={c.at} value={c.at}>{c.title}</NativeSelectOption>)}
            </NativeSelect>
          </label>
        )}
        {paged && (
          <label className="grid gap-1.5 font-medium">Start at page, of {draft.total}
            <Input type="number" inputMode="numeric" min={1} max={draft.total} required value={typed}
              onChange={(e) => { setTyped(e.target.value); const n = Math.trunc(Number(e.target.value)); if (n >= 1 && n <= draft.total!) setAt(n - 1); }} />
          </label>
        )}
      </div>
      <Preview draft={draft} at={at} />
      <Button type="submit" className="h-11"><Play className="fill-current" />Start listening</Button>
    </form>
  );
}

export default function StartBook() {
  const draft = useStage((s) => s.draft);
  return (
    <Dialog open={!!draft} onOpenChange={(o) => { if (!o) offer(null); }}>
      <DialogContent className="max-h-[calc(100svh-2rem)] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">Where should it start?</DialogTitle>
          <DialogDescription>Skip the title page and the preface if you like. The next page gets ready while you listen.</DialogDescription>
        </DialogHeader>
        {draft && <Setup key={`${draft.title}${draft.total}`} draft={draft} />}
      </DialogContent>
    </Dialog>
  );
}
