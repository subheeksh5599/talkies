import { Fraunces, Inter, Noto_Serif_Devanagari } from "next/font/google";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", weight: ["400", "600", "800"] });
const ui = Inter({ subsets: ["latin"], variable: "--font-ui" });
const script = Noto_Serif_Devanagari({ subsets: ["devanagari"], variable: "--font-script", weight: ["400", "600"] });

export default function PlayerLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${ui.variable} ${script.variable}`} style={{ fontFamily: "var(--font-ui), system-ui, sans-serif" }}>{children}</div>;
}
