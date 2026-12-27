"use client";

// Links to "/" are plain <a> on purpose: the home page has its own stylesheet, and a client-side
// navigation would keep both loaded.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, AudioLines, BookmarkCheck, BookOpen, Check, ImagePlus, LibraryBig, LoaderCircle, MessageCircle, UsersRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem,
  SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { langName } from "@/lib/book";
import { waiting } from "@/lib/recall";
import { addPage, boot, clearFailure, currentBook, listenIn, openBook, startsNewBook, toggle, useStage } from "@/lib/stage";
import { LANGS, type Lang } from "@/lib/types";
import AddPage from "./add-page";
import { Corners, Mark, useBook } from "./bits";
import { useNow } from "./clock";
import PlayerBar from "./player-bar";

const NAV = [
  { href: "/dashboard", label: "Perform", icon: BookOpen },
  { href: "/dashboard/ask", label: "Ask a character", icon: MessageCircle },
  { href: "/dashboard/remember", label: "Remember", icon: BookmarkCheck },
  { href: "/dashboard/cast", label: "Cast", icon: UsersRound },
  { href: "/dashboard/voices", label: "Voices", icon: AudioLines },
  { href: "/dashboard/library", label: "Library", icon: LibraryBig },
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
            <SidebarMenuButton size="lg" render={<a href="/" aria-label="Talkies home page" />}>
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
                  <span className="text-xs font-normal text-muted-foreground">{langName(b.lang)}, {b.pages.length} {b.pages.length === 1 ? "page" : "pages"}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      {process.env.NEXT_PUBLIC_HOME && (
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton className="h-9 rounded-lg text-muted-foreground max-md:h-11" tooltip="Back to the site" render={<a href="/" />}><ArrowLeft strokeWidth={1.75} /><span>Back to the site</span></SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}

function Top({ onAdd }: { onAdd: () => void }) {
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
        <Button onClick={onAdd} disabled={!!steps} aria-label="Add a page"><ImagePlus /><span className="hidden sm:inline">Add a page</span></Button>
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

export default function Shell({ children }: { children: React.ReactNode }) {
  const [adding, setAdding] = useState(false);
  const [over, setOver] = useState(false);
  const book = useBook();
  useEffect(() => { boot(); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.code !== "Space" || e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, button, a, [role=dialog], [role=menu]")) return;
      e.preventDefault();
      if (!useStage.getState().steps) toggle();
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
            onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) addPage(f, startsNewBook(currentBook(useStage.getState()))); }}
          >
            <Top onAdd={() => setAdding(true)} />
            <Notices />
            <div className="relative min-h-0 flex-1">
              <div className="h-full overflow-y-auto overscroll-contain [scrollbar-gutter:stable]" data-scroll>{children}</div>
              <Corners />
            </div>
            <PlayerBar />
            {over && <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-live text-lg font-medium">{startsNewBook(book) ? "Drop to start a new book with this page" : "Drop to add this page to the open book"}</div>}
          </SidebarInset>
          <AddPage open={adding} onOpenChange={setAdding} />
        </SidebarProvider>
      </Toaster>
    </TooltipProvider>
  );
}
