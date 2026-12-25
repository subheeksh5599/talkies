import type { Metadata } from "next";
import Perform from "@/components/dash/perform";

export const metadata: Metadata = { title: { absolute: "Perform | Talkies" } };

export default function Page() {
  return <Perform />;
}
