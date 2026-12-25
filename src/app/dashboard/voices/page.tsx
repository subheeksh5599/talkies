import type { Metadata } from "next";
import Voices from "@/components/dash/voices";

export const metadata: Metadata = { title: "Voices" };

export default function Page() {
  return <Voices />;
}
