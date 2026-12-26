"use client";

import { useRef, useState } from "react";
import { Camera, FileImage } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addPage, performNextSample, startsNewBook, unlock } from "@/lib/stage";
import { cn } from "@/lib/utils";
import { useBook } from "./bits";

const TYPES = "image/*,application/pdf";

export default function AddPage({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const book = useBook();
  // what the visitor picked, for the book they picked it on
  const [picked, setPicked] = useState<{ book: string; fresh: boolean } | null>(null);
  const [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const asNew = !book || (picked?.book === book.id ? picked.fresh : startsNewBook(book));

  const send = (f?: File | null) => {
    if (!f) return;
    onOpenChange(false);
    addPage(f, asNew);
  };
  const chosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    send(e.target.files?.[0]);
    e.target.value = "";
  };
  const choose = (r: typeof file) => {
    unlock();
    r.current?.click();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">Add a page</DialogTitle>
          <DialogDescription>One flat, well-lit page per photo. JPEG, PNG or a one-page PDF.</DialogDescription>
        </DialogHeader>
        <input ref={file} type="file" hidden accept={TYPES} onChange={chosen} />
        <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={chosen} />
        {book && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Where does it go?</legend>
            {[
              { on: !asNew, fresh: false, title: book.title, note: `Page ${book.pages.length + 1}. Everyone already in the book keeps their voice` },
              { on: asNew, fresh: true, title: "A new book", note: "The language is detected from the page" },
            ].map((o) => (
              <label key={o.title} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-focus-visible:outline-2 has-focus-visible:outline-ring", o.on && "border-foreground bg-muted")}>
                <input type="radio" name="where" className="mt-1 accent-foreground" checked={o.on} onChange={() => setPicked({ book: book.id, fresh: o.fresh })} />
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{o.title}</span><span className="block text-xs text-muted-foreground">{o.note}</span></span>
              </label>
            ))}
          </fieldset>
        )}
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files?.[0]); }}
          className={cn("flex flex-col items-center gap-4 rounded-lg border border-dashed border-input px-4 py-8", over && "bg-live")}
        >
          <p className="text-sm text-muted-foreground">Drop a photo here</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="lg" className="px-4" onClick={() => choose(file)}><FileImage />Choose a file</Button>
            <Button size="lg" variant="outline" className="px-4 md:hidden" onClick={() => choose(camera)}><Camera />Use the camera</Button>
          </div>
        </div>
        {book?.nextImage && (
          <p className="text-sm text-muted-foreground">
            No book to hand?{" "}
            <button className="font-medium whitespace-nowrap text-foreground underline underline-offset-4" onClick={() => { onOpenChange(false); performNextSample(); }}>Try the next sample page</button>
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
