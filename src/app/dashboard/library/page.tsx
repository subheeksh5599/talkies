import type { Metadata } from "next";
import Library from "@/components/dash/library";

export const metadata: Metadata = { title: "Library" };

export default function Page() {
  return <Library />;
}
