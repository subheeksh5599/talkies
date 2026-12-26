"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { langName, linesOf, MOOD, nameOf, NARRATOR, persona, voiceOf } from "@/lib/book";
import { hearRole, recast, useStage } from "@/lib/stage";
import type { Emotion } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LEFT, Loading, PageBody, RIGHT, Rule, Section, Tile, useBook } from "./bits";
import VoiceTable, { Pitch, PITCH } from "./voice-table";

export function announce(name: string, voice: string, undo?: () => void) {
  toast.add({ title: `${name} is now voiced by ${persona(voice).name}`, actionProps: { children: "Undo", onClick: undo } });
}

export default function Cast() {
  const book = useBook();
  const { ready, listen, steps } = useStage();
  const [editing, setEditing] = useState<string | null>(null);
  if (!ready) return <Loading />;
  if (!book) return <PageBody><Section><p className="text-muted-foreground">Open a book to see who is in it.</p></Section></PageBody>;

  const roles = [{ id: NARRATOR, about: "Reads everything that isn't spoken aloud" }, ...book.cast.map((c) => ({ id: c.id, about: `${c.gender === "female" ? "Female" : "Male"}, ${c.age}, ${c.traits}` }))];
  const person = book.cast.find((c) => c.id === editing);

  return (
    <PageBody>
      <Section><p className="max-w-prose text-muted-foreground">Everyone in <span className="text-foreground">{book.title}</span>, in their {langName(listen)} voices. Nobody new gets a voice that is already taken.</p></Section>
      <Rule />
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={LEFT}>Role</TableHead>
            <TableHead>Voice</TableHead>
            <TableHead className="hidden lg:table-cell">Pitch</TableHead>
            <TableHead className="hidden text-right lg:table-cell">Lines</TableHead>
            <TableHead className="hidden xl:table-cell">Moods</TableHead>
            <TableHead className={RIGHT}><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.map((r) => {
            const v = voiceOf(book, r.id, listen);
            const own = linesOf(book, r.id);
            const count = new Map<Emotion, number>();
            own.forEach(({ s }) => count.set(s.emotion, (count.get(s.emotion) ?? 0) + 1));
            const moods = [...count].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => MOOD[m]).join(", ");
            return (
              <TableRow key={r.id}>
                <TableCell className={cn("py-4 whitespace-normal", LEFT)}>
                  <span className="flex items-start gap-3">
                    <Tile book={book} who={r.id} className="size-10 max-[359px]:hidden" />
                    <span className="min-w-0"><span className="block text-base font-medium">{nameOf(book, r.id)}</span><span className="block max-w-72 text-sm text-muted-foreground">{r.about}</span></span>
                  </span>
                </TableCell>
                <TableCell className="px-1 whitespace-normal sm:px-2">
                  {v ? <><span className="block font-medium">{persona(v.voice).name}</span><span className="block text-sm text-muted-foreground">{persona(v.voice).style}{v.manual ? ", your pick" : ""}</span></> : <span className="text-muted-foreground">Not cast yet</span>}
                </TableCell>
                <TableCell className="hidden lg:table-cell"><Pitch hz={v && PITCH.get(v.voice)} /></TableCell>
                <TableCell className="num hidden text-right lg:table-cell">{own.length}</TableCell>
                <TableCell className="hidden whitespace-normal text-muted-foreground xl:table-cell">{moods}</TableCell>
                <TableCell className={RIGHT}>
                  <span className="flex flex-col items-end justify-end gap-1 sm:flex-row">
                    <Button variant="ghost" onClick={() => hearRole(r.id)} disabled={!!steps || !own.length || !v} aria-label={`Hear ${nameOf(book, r.id)}`}><Volume2 /><span className="max-[359px]:hidden">Hear</span></Button>
                    <Button variant="outline" onClick={() => setEditing(r.id)} disabled={!!steps} aria-label={`Change the voice of ${nameOf(book, r.id)}`}>Change</Button>
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <Rule />

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85svh] grid-cols-1 content-start gap-5 overflow-y-auto p-6 sm:max-w-2xl">
          {editing && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg">A new voice for {nameOf(book, editing)}</DialogTitle>
                <DialogDescription>Each audition reads the line you stopped on.</DialogDescription>
              </DialogHeader>
              <VoiceTable key={editing} compact speaker={editing} start={{ lang: listen, gender: person?.gender }} action={(v) => (
                <Button variant="outline" disabled={voiceOf(book, editing, listen)?.voice === v.id} onClick={() => { announce(nameOf(book, editing), v.id, recast(editing, v.id)); setEditing(null); }}>
                  {voiceOf(book, editing, listen)?.voice === v.id ? "Current" : "Cast"}
                </Button>
              )} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageBody>
  );
}
