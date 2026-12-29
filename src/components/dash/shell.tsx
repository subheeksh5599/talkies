"use client";

// Links to "/" are plain <a> on purpose: the home page has its own stylesheet, and a client-side
// navigation would keep both loaded.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, AudioLines, BookmarkCheck, BookOpen, BookPlus, Check, LibraryBig, LoaderCircle, MessageCircle, NotebookPen, UsersRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem,
  SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { langName, pageTotal } from "@/lib/book";
import { openFiles } from "@/lib/content";
import { followMediaKeys } from "@/lib/session";
import { waiting } from "@/lib/recall";
import { addPage, boot, clearFailure, currentBook, listenIn, offer, openBook, skip, startsNewBook, toggle, useStage } from "@/lib/stage";
import { LANGS, type Lang } from "@/lib/types";
import { Corners, Mark, useBook } from "./bits";
import { useNow } from "./clock";
import PlayerBar from "./player-bar";
import StartBook from "./start-book";

const NAV = [
  { href: "/dashboard/library", label: "Library", icon: LibraryBig },
  { href: "/dashboard", label: "Perform", icon: BookOpen },
  { href: "/dashboard/ask", label: "Ask a character", icon: MessageCircle },
  { href: "/dashboard/remember", label: "Remember", icon: BookmarkCheck },
  { href: "/dashboard/notes", label: "Notes", icon: NotebookPen },
  { href: "/dashboard/cast", label: "Cast", icon: UsersRound },
  { href: "/dashboard/voices", label: "Voices", icon: AudioLines },
];

function Side() {
  const path = usePathname();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const { books, bookId, steps, cards, pos } = useStage();
  const book = useBook();
  const now = useNow();
  const due = book ? waiting(book, cards[book.id] ?? [], pos, now) : 0;
  const close = () => setOpenMobile(false);
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" aria-label="Talkies home page" />}>
              <Mark className="size-7! group-data-[collapsible=icon]:size-8!" />
              <span className="text-xl font-semibold tracking-tight text-heading group-data-[collapsible=icon]:hidden">Talkies</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className="gap-0.5">
            {NAV.map(({ href, label, icon: Icon }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton className="h-9 rounded-lg font-medium max-md:h-11 data-active:shadow-raise" tooltip={label} isActive={path === href} render={<Link href={href} aria-current={path === href ? "page" : undefined} onClick={close} />}>
                  <Icon strokeWidth={1.75} /><span>{label}</span>
                  {href === "/dashboard/remember" && due > 0 && <span className="sr-only">, {due} waiting</span>}
                </SidebarMenuButton>
                {href === "/dashboard/remember" && due > 0 && <SidebarMenuBadge aria-hidden="true" className="end-2 top-2! max-md:top-3!">{due}</SidebarMenuBadge>}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup className="mt-4 group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel className="text-muted-foreground">Books on this device</SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            {books.map((b) => (
              <SidebarMenuItem key={b.id}>
                <SidebarMenuButton className="h-auto flex-col items-start gap-0.5 rounded-lg py-2 data-active:shadow-raise" isActive={b.id === bookId} disabled={!!steps}
                  aria-pressed={b.id === bookId}
                  onClick={() => { if (b.id !== bookId) openBook(b.id); if (path === "/dashboard/library") router.push("/dashboard"); close(); }}>
                  <span className="w-full truncate">{b.title}</span>
                  <span className="text-xs font-normal text-muted-foreground">{langName(b.lang)}{pageTotal(b) && `, ${pageTotal(b)} ${pageTotal(b) === 1 ? "page" : "pages"}`}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-9 rounded-lg text-muted-foreground max-md:h-11" tooltip="Back to the site" render={<Link href="/" />}><ArrowLeft strokeWidth={1.75} /><span>Back to the site</span></SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function Top() {
  const path = usePathname();
  const book = useBook();
  const { listen, steps } = useStage();
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 md:px-6">
      <SidebarTrigger className="-ml-2 size-9 max-md:size-11" />
      <h1 className="min-w-0 truncate text-base font-medium text-heading">{NAV.find((n) => n.href === path)?.label ?? "Talkies"}</h1>
      <div className="ml-auto flex items-center gap-2">
        {book && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden md:inline">Listen in</span>
            <NativeSelect className="w-28 text-foreground sm:w-auto" aria-label="Listening language" value={listen} disabled={!!steps} onChange={(e) => listenIn(e.target.value as Lang)}>
              {LANGS.map((l) => <NativeSelectOption key={l.code} value={l.code}>{l.name}</NativeSelectOption>)}
            </NativeSelect>
          </label>
        )}
        {path !== "/dashboard/library" && <Button nativeButton={false} render={<Link href="/dashboard/library" />} aria-label="Add a book"><BookPlus /><span className="hidden sm:inline">Add a book</span></Button>}
      </div>
    </header>
  );
}

function Notices() {
  const { steps, failure } = useStage();
  return (
    <div aria-live="polite" className="shrink-0">
      {steps && (
        <ol className="flex flex-wrap gap-x-6 gap-y-2 border-b bg-muted px-4 py-3 text-sm md:px-6">
          {steps.map((s, i) => {
            const now = !s.done && steps.slice(0, i).every((x) => x.done);
            return (
              <li key={s.key} className={s.done || now ? "flex items-center gap-2" : "flex items-center gap-2 text-muted-foreground"}>
                {s.done ? <Check className="size-4" /> : now ? <LoaderCircle className="size-4 animate-spin" /> : <span className="size-4" />}
                {s.label}
                {s.ms !== undefined && <span className="num text-muted-foreground">{(s.ms / 1000).toFixed(1)} s</span>}
              </li>
            );
          })}
        </ol>
      )}
      {failure && (
        <div role="alert" className="flex items-start gap-3 border-b bg-muted px-4 py-3 text-sm text-destructive md:px-6">
          <p className="min-w-0 flex-1">{failure.text}</p>
          <Button variant="ghost" size="icon-sm" onClick={clearFailure} aria-label="Dismiss"><X /></Button>
        </div>
      )}
    </div>
  );
}

/** A photo goes into the book being photographed; anything else is a book of its own. */
async function drop(files: File[]) {
  if (!files.length || useStage.getState().steps) return;
  const book = currentBook(useStage.getState());
  if (files.length === 1 && files[0].type.startsWith("image/") && !startsNewBook(book)) return void addPage(files[0], false);
  try {
    offer(await openFiles(files));
  } catch (e) {
    useStage.setState({ failure: { text: (e as Error).message } });
  }
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const [over, setOver] = useState(false);
  const book = useBook();
  useEffect(() => { boot(); return followMediaKeys(); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || t.closest("input, textarea, select, [role=dialog], [role=menu], [role=radiogroup]")) return;
      const by = e.code === "ArrowRight" ? 1 : e.code === "ArrowLeft" ? -1 : 0;
      // space on a focused button or link belongs to that button or link
      if (!by && (e.code !== "Space" || t.closest("button, a"))) return;
      e.preventDefault();
      if (useStage.getState().steps) return;
      if (by) skip(by);
      else toggle();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  return (
    <TooltipProvider>
      <Toaster>
        <SidebarProvider className="h-svh">
          <Side />
          <SidebarInset
            className="min-h-0 min-w-0 overflow-hidden"
            onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
            onDrop={(e) => { e.preventDefault(); setOver(false); drop([...e.dataTransfer.files]); }}
          >
            <Top />
            <Notices />
            <div className="relative min-h-0 flex-1">
              <div className="h-full overflow-y-auto overscroll-contain [scrollbar-gutter:stable]" data-scroll>{children}</div>
              <Corners />
            </div>
            <PlayerBar />
            {over && <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-live text-lg font-medium">{startsNewBook(book) ? "Drop to add a book" : "Drop a photo to add it to the open book, or a file to add a new one"}</div>}
          </SidebarInset>
          <StartBook />
        </SidebarProvider>
      </Toaster>
    </TooltipProvider>
  );
}
