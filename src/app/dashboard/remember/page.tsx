import type { Metadata } from "next";
import Remember from "@/components/dash/remember";

export const metadata: Metadata = { title: "Remember" };

export default function Page() {
  return <Remember />;
}
