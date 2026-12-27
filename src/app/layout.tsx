import type { Metadata, Viewport } from "next";

const title = "Talkies: hear any page performed";
const description =
  "Photograph a page of any book in an Indian language and hear it performed as a radio drama: a narrator, a distinct voice for every character, and the mood of every line.";

export const metadata: Metadata = {
  metadataBase: new URL("https://talkies-ten.vercel.app"),
  title,
  description,
  openGraph: { title, description, siteName: "Talkies", type: "website" },
  twitter: { card: "summary_large_image", title, description },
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
