// Puts the decoders and fonts pdf.js loads at run time where the site can serve them. Scanned books need them.
import { cpSync } from "node:fs";
for (const d of ["wasm", "cmaps", "standard_fonts"]) cpSync(`node_modules/pdfjs-dist/${d}`, `public/pdfjs/${d}`, { recursive: true });
