import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, Noto_Serif_Devanagari } from "next/font/google";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display", weight: ["400", "600", "800"] });
const ui = Inter({ subsets: ["latin"], variable: "--font-ui" });
const script = Noto_Serif_Devanagari({ subsets: ["devanagari"], variable: "--font-script", weight: ["400", "600"] });

export const metadata: Metadata = {
  title: "Talkies — hear any page performed",
  description:
    "Photograph a page of any book in an Indian language and hear it performed as a radio drama: a narrator, a distinct voice for every character, and the mood of every line.",
};

export const viewport: Viewport = { themeColor: "#120d0a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable} ${script.variable}`}>
      <body>{children}</body>
    </html>
  );
}
