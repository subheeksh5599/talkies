// Page photos: shrunk before upload, kept in IndexedDB on the listener's device (localStorage is too small for images).

import type { Content } from "./content";

const DB = "talkies";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, no) => {
      const r = fn(db.transaction(STORE, mode).objectStore(STORE));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  } finally {
    db.close();
  }
}

export const savePhoto = (pageId: string, blob: Blob) => run("readwrite", (s) => s.put(blob, pageId)).catch(() => undefined);
export const loadPhoto = (pageId: string) => run<Blob | undefined>("readonly", (s) => s.get(pageId)).catch(() => undefined);

// a whole book waiting to be performed sits beside the photos, under its own key
const bookKey = (id: string) => `book:${id}`;
export const saveContent = (id: string, c: Content) => run("readwrite", (s) => s.put(c, bookKey(id)));
export const loadContent = (id: string) => run<Content | undefined>("readonly", (s) => s.get(bookKey(id))).catch(() => undefined);

/** Books can be brought back after removal until the page is reloaded, so their files go at the next start. */
export async function dropOrphans(books: string[]) {
  const keys = await run("readonly", (s) => s.getAllKeys()).catch(() => []);
  for (const k of keys) if (String(k).startsWith("book:") && !books.includes(String(k).slice(5))) await run("readwrite", (s) => s.delete(k)).catch(() => {});
}

const MAX_UPLOAD = 4 * 1024 * 1024; // hosted functions refuse bodies over about 4.5 MB
const MAX_SIDE = 2400;

/** Phone photos arrive at 3 to 12 MB, sometimes as HEIC. Send a JPEG the reader accepts. */
export async function prepare(file: Blob): Promise<Blob> {
  if (file.type === "application/pdf") {
    if (file.size > MAX_UPLOAD) throw new Error("That PDF is over 4 MB. Send one page at a time.");
    return file;
  }
  if (/^image\/(jpeg|png)$/.test(file.type) && file.size < 1_500_000) return file;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser can't open that file. Use a JPEG or PNG photo, or a one-page PDF.");
  }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const out = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.88));
  if (!out) throw new Error("Couldn't prepare that photo.");
  return out;
}
