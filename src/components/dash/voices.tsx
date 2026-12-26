"use client";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { langName, nameOf, NARRATOR } from "@/lib/book";
import { recast, useStage } from "@/lib/stage";
import { Loading, PageBody, Rule, Section, Tile, useBook } from "./bits";
import { announce } from "./cast";
import VoiceTable, { VOICES } from "./voice-table";

const OFFERED = VOICES.filter((v) => v.cast).length;

export default function Voices() {
  const book = useBook();
  const { ready, listen, steps } = useStage();
  if (!ready) return <Loading />;
  return (
    <PageBody>
      <Section><p className="max-w-prose text-muted-foreground">
        {OFFERED} of {VOICES.length} catalogue voices. The rest are left out because their measured pitch didn&apos;t match their name. Each audition reads the line you stopped on, in {langName(listen)}.
      </p></Section>
      <Rule />
      <VoiceTable start={{ lang: listen }} action={(v) => book && (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" className="max-[359px]:px-2.5" disabled={!!steps} />}>Cast as</DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {[NARRATOR, ...book.cast.map((c) => c.id)].map((id) => (
              <DropdownMenuItem key={id} className="gap-3 py-2" onClick={() => announce(nameOf(book, id), v.id, recast(id, v.id))}>
                <Tile book={book} who={id} className="size-6 text-xs" />{nameOf(book, id)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )} />
    </PageBody>
  );
}
