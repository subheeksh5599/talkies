import type { Metadata } from "next";
import Cast from "@/components/dash/cast";

export const metadata: Metadata = { title: "Cast" };

export default function Page() {
  return <Cast />;
}
