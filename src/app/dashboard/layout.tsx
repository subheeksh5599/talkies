import type { Metadata } from "next";
import { Noto_Serif_Devanagari } from "next/font/google";
import localFont from "next/font/local";
import Shell from "@/components/dash/shell";
import "@/styles/dashboard.css";

// the Latin part of Pretendard 1.3.9, unmodified: the home page's own fallback face
const ui = localFont({ src: "../../fonts/pretendard/PretendardVariable.subset.91.woff2", weight: "45 920", variable: "--ui" });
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
