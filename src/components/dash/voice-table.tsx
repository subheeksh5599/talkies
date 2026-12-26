"use client";

import { useMemo, useState } from "react";
import { LoaderCircle, Search, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { langName, NARRATOR, persona } from "@/lib/book";
import { audition, useStage } from "@/lib/stage";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";
import catalog from "@/lib/voices.json";
import { LEFT, RIGHT } from "./bits";

export type CatalogVoice = { id: string; name: string; lang: Lang; gender: "male" | "female"; style: string; desc: string; f0: number | null; cast: boolean };
export const VOICES = catalog as CatalogVoice[];
export const PITCH = new Map(VOICES.map((v) => [v.id, v.f0]));

const LOW = 70;
const HIGH = 350;

/** Where a measured pitch sits between a deep and a high voice. */
export function Pitch({ hz }: { hz: number | null | undefined }) {
  if (!hz) return <span className="text-muted-foreground">Not measured</span>;
  return (
    <span className="flex items-center gap-3">
      <span className="num w-14 text-right">{Math.round(hz)} Hz</span>
      <span aria-hidden="true" className="relative hidden h-1 w-24 rounded-full bg-border lg:block">
        <span className="absolute -top-1 h-3 w-1 rounded-full bg-foreground" style={{ left: `${Math.min(96, Math.max(0, ((hz - LOW) / (HIGH - LOW)) * 100))}%` }} />
      </span>
    </span>
  );
}

const LANGUAGES = [...new Set(VOICES.map((v) => v.lang))];
const STYLES = [...new Set(VOICES.map((v) => v.style))].sort();
const SMALL = 12;

export default function VoiceTable({ start, action, speaker = NARRATOR, compact = false }: {
  start: { lang?: Lang; gender?: string };
  action: (v: CatalogVoice) => React.ReactNode;
  speaker?: string;
  compact?: boolean;
}) {
  const { clip, loading } = useStage();
  const [f, setF] = useState({ q: "", lang: start.lang ?? "", gender: start.gender ?? "", style: "" });
  const [all, setAll] = useState(false);
  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return VOICES.filter((v) => v.cast && (!f.lang || v.lang === f.lang) && (!f.gender || v.gender === f.gender) && (!f.style || v.style === f.style) && (!q || `${v.name} ${v.style} ${v.desc}`.includes(q)))
      .sort((a, b) => (a.f0 ?? 0) - (b.f0 ?? 0));
  }, [f]);
  const shown = all ? rows : rows.slice(0, SMALL);
  const change = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setF({ ...f, [k]: e.target.value }); setAll(false); };

  // in a dialog the table keeps to the dialog's own padding
  const left = compact ? "pl-0" : LEFT;
  const right = compact ? "pr-0" : RIGHT;

  return (
    <div className="min-w-0">
      <div className={cn("flex flex-wrap items-center gap-2", !compact && "pt-6", left, right)}>
        <div className="relative min-w-40 flex-1">
          <Search aria-hidden="true" className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search voices" placeholder="Name or style" className="pl-8" value={f.q} onChange={change("q")} />
        </div>
        <NativeSelect aria-label="Language" value={f.lang} onChange={change("lang")}>
          <NativeSelectOption value="">Any language</NativeSelectOption>
          {LANGUAGES.map((l) => <NativeSelectOption key={l} value={l}>{langName(l)}</NativeSelectOption>)}
        </NativeSelect>
        <NativeSelect aria-label="Gender" value={f.gender} onChange={change("gender")}>
          <NativeSelectOption value="">Any gender</NativeSelectOption>
          <NativeSelectOption value="female">Female</NativeSelectOption>
          <NativeSelectOption value="male">Male</NativeSelectOption>
        </NativeSelect>
        {!compact && (
          <NativeSelect aria-label="Style" value={f.style} onChange={change("style")}>
            <NativeSelectOption value="">Any style</NativeSelectOption>
            {STYLES.map((s) => <NativeSelectOption key={s} value={s}>{persona(`x_x_${s}`).style}</NativeSelectOption>)}
          </NativeSelect>
        )}
      </div>
      <p className={cn("mt-4 text-sm text-muted-foreground", left, right)} role="status">{rows.length} {rows.length === 1 ? "voice" : "voices"}, deepest first</p>
      {rows.length === 0 ? (
        <div className={cn("py-10", left, right)}>
          <p className="font-medium">No voice matches</p>
          <Button variant="outline" className="mt-3" onClick={() => setF({ q: "", lang: "", gender: "", style: "" })}>Clear the filters</Button>
        </div>
      ) : (
        <Table className="mt-2">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={left}>Voice</TableHead>
              {!compact && <TableHead className="hidden lg:table-cell">Language</TableHead>}
              <TableHead className={compact ? "hidden sm:table-cell" : ""}>Pitch</TableHead>
              <TableHead className={right}><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((v) => {
              const on = clip?.kind === "voice" && clip.key === v.id;
              return (
                <TableRow key={v.id} className={on ? "bg-live hover:bg-live" : ""}>
                  <TableCell className={cn("py-2.5 whitespace-normal", left)}>
                    <span className="block font-medium">{persona(v.id).name}</span>
                    <span className="block text-xs text-muted-foreground">{persona(v.id).style}, {v.desc}</span>
                  </TableCell>
                  {!compact && <TableCell className="hidden lg:table-cell">{langName(v.lang)}</TableCell>}
                  <TableCell className={compact ? "hidden sm:table-cell" : ""}><Pitch hz={v.f0} /></TableCell>
                  <TableCell className={right}>
                    <span className="flex justify-end gap-1">
                      <Button variant="ghost" className="max-[359px]:px-2" onClick={() => audition(v.id, speaker)} aria-label={`Hear ${persona(v.id).name}, ${persona(v.id).style}`}>
                        {on && loading ? <LoaderCircle className="animate-spin" /> : <Volume2 />}<span className="hidden sm:inline">Hear</span>
                      </Button>
                      {action(v)}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {rows.length > SMALL && !all && <div className={cn("border-t py-4", left, right)}><Button variant="outline" onClick={() => setAll(true)}>Show all {rows.length}</Button></div>}
    </div>
  );
}
