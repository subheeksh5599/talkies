import type { Metadata } from "next";
import Notes from "@/components/dash/notes";

export const metadata: Metadata = { title: "Notes" };

export default function Page() {
  return <Notes />;
}
