import type { Metadata } from "next";
import { Instrument_Sans, Noto_Serif_Devanagari } from "next/font/google";
import Shell from "@/components/dash/shell";
import "@/styles/dashboard.css";

const ui = Instrument_Sans({ subsets: ["latin"], variable: "--ui" });
const script = Noto_Serif_Devanagari({ subsets: ["devanagari"], variable: "--script", weight: ["400", "600"] });

export const metadata: Metadata = { title: { template: "%s | Talkies", default: "Talkies" } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* on :root, so menus and dialogs rendered into the body get the same faces */}
      <style>{`:root{--ui:${ui.style.fontFamily};--script:${script.style.fontFamily}}`}</style>
      <Shell>{children}</Shell>
    </>
  );
}
