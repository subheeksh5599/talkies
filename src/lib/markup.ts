// The running text of a web page or an EPUB chapter. Browser only: it needs DOMParser.

import { paragraphsOf } from "./pages";

const BLOCK = new Set("ADDRESS,ARTICLE,ASIDE,BLOCKQUOTE,DD,DIV,DL,DT,FIGCAPTION,FIGURE,FOOTER,H1,H2,H3,H4,H5,H6,HEADER,HR,LI,MAIN,OL,P,PRE,SECTION,TABLE,TD,TR,UL".split(","));
const SKIP = "script,style,noscript,svg,math,sup.reference,.references,.noprint,.ws-noexport,.pagenum,.mw-editsection,.metadata,table,nav,[hidden]";

export function textOf(doc: Document): string[] {
  doc.querySelectorAll(SKIP).forEach((e) => e.remove());
  let out = "";
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) out += (n.textContent ?? "").replace(/\s+/g, " ");
    else if (n.nodeName.toUpperCase() === "BR") out += "\n";
    else {
      const block = BLOCK.has(n.nodeName.toUpperCase());
      if (block) out += "\n\n";
      n.childNodes.forEach(walk);
      if (block) out += "\n\n";
    }
  };
  if (doc.body) walk(doc.body);
  // blank lines are certain here, so a page with a single paragraph is not split at its line breaks
  return paragraphsOf(out + "\n\n.").filter((p) => p !== "." && /[\p{L}\p{N}]/u.test(p));
}
