import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://talkies-ten.vercel.app"),
  title: "Talkies: hear any page performed",
  description:
    "Photograph a page of any book in an Indian language and hear it performed as a radio drama: a narrator, a distinct voice for every character, and the mood of every line.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Bare on purpose: the home page, the dashboard and the first player each bring their own stylesheet.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
