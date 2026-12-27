import { Noto_Sans_Devanagari } from "next/font/google";
import localFont from "next/font/local";
import "@/styles/home.css";

const ui = localFont({ src: "../../fonts/pretendard/PretendardVariable.subset.91.woff2", weight: "45 920", variable: "--ui" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--deva", weight: ["400", "600"] });

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${ui.variable} ${deva.variable}`}>{children}</div>;
}
