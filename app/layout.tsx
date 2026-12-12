import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady | Clear project briefs",
  description: "Turn a client request into an editable project brief with source-backed requirements, open decisions and questions to clarify scope.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
