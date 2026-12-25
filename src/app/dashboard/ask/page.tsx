import type { Metadata } from "next";
import Ask from "@/components/dash/ask";

export const metadata: Metadata = { title: "Ask a character" };

export default function Page() {
  return <Ask />;
}
