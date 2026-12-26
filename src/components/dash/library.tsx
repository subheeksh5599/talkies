"use client";

import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { clampPos, langName, lineNo, tag, totalLines } from "@/lib/book";
import { openBook, playAt, removeBook, removePage, renameBook, SAMPLE, unlock, useStage } from "@/lib/stage";
import { loadPlaces } from "@/lib/store";
import type { Book } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LEFT, Loading, PageBody, RIGHT, Rule, Section } from "./bits";

const secs = (ms?: number) => (ms === undefined ? "" : `${(ms / 1000).toFixed(1)} s`);
const undoable = (title: string, undo: () => void) => toast.add({ title, actionProps: { children: "Undo", onClick: undo } });

function Title({ book }: { book: Book }) {
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <div className="flex min-w-0 flex-wrap items-center gap-x-2">
        <h2 className="min-w-0 font-script text-2xl font-semibold text-heading" lang={tag(book.lang)}>{book.title}</h2>
        <Button variant="ghost" onClick={() => setDraft(book.title)} aria-label={`Rename ${book.title}`}>Rename</Button>
      </div>
    );
  }
  const done = () => { renameBook(book.id, draft); setDraft(null); };
  return (
    <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); done(); }}>
      <Input autoFocus aria-label="Book title" className="max-w-sm" maxLength={120} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} />
      <Button type="submit" disabled={!draft.trim()}>Save</Button>
      <Button type="button" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
    </form>
  );
}

export default function Library() {
  const { ready, books, bookId, pos, steps } = useStage();
  const router = useRouter();
  if (!ready) return <Loading />;
  if (!books.length) return <PageBody><Section><h2 className="title text-3xl">No books yet</h2><p className="mt-3 text-muted-foreground">Add a page and it starts one.</p></Section></PageBody>;
  const places = loadPlaces();
  const go = (id: string, page?: number) => {
    unlock();
    if (id !== bookId) openBook(id);
    if (page !== undefined) playAt({ page, seg: 0 });
    router.push("/dashboard");
  };

  return (
    <PageBody>
      {books.map((b) => {
        const total = totalLines(b);
        const at = lineNo(b, b.id === bookId ? pos : clampPos(b, places[b.id]?.pos));
        const pristine = b.id === SAMPLE && !b.touched;
        return (
          <Fragment key={b.id}>
            <section aria-label={b.title}>
              <Section className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 basis-72">
                  <Title book={b} />
                  <p className="mt-1 text-sm text-muted-foreground">Printed in {langName(b.lang)}. You stopped at line {at} of {total}.</p>
                </div>
                <div className="flex gap-2">
                  <Button variant={b.id === bookId ? "default" : "outline"} disabled={!!steps} onClick={() => go(b.id)}>{at > 1 ? "Continue" : "Open"}</Button>
                  {!pristine && (
                    <Button variant="ghost" disabled={!!steps} onClick={() => undoable(b.id === SAMPLE ? "Sample book put back as it was" : `Removed ${b.title}`, removeBook(b.id))}>
                      {b.id === SAMPLE ? "Reset the sample" : "Remove"}
                    </Button>
                  )}
                </div>
              </Section>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={LEFT}>Page</TableHead>
                    <TableHead className="text-right">Lines</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Read in</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Directed in</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Cast in</TableHead>
                    <TableHead className={RIGHT}><span className="sr-only">Actions</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {b.pages.map((p, i) => (
                    <TableRow key={p.id}>
                      <TableCell className={cn("max-w-0 py-3 sm:w-1/2", LEFT)}><span className="font-medium">Page {i + 1}</span><span className="block truncate font-script text-sm text-muted-foreground" lang={tag(b.lang)}>{p.segments[0]?.text}</span></TableCell>
                      <TableCell className="num text-right">{p.segments.length}</TableCell>
                      <TableCell className="num hidden text-right sm:table-cell">{secs(p.timings?.readMs)}</TableCell>
                      <TableCell className="num hidden text-right sm:table-cell">{secs(p.timings?.directMs)}</TableCell>
                      <TableCell className="num hidden text-right sm:table-cell">{secs(p.timings?.castMs)}</TableCell>
                      <TableCell className={RIGHT}>
                        <span className="flex justify-end gap-1">
                          <Button variant="ghost" disabled={!!steps} onClick={() => go(b.id, i)} aria-label={`Play page ${i + 1} of ${b.title}`}>Play</Button>
                          {b.pages.length > 1 && <Button variant="ghost" disabled={!!steps} aria-label={`Remove page ${i + 1} of ${b.title}`} onClick={() => { const undo = removePage(b.id, i); if (undo) undoable(`Removed page ${i + 1}`, undo); }}>Remove</Button>}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
            <Rule />
          </Fragment>
        );
      })}
    </PageBody>
  );
}
