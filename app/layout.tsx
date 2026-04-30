import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Peer Evaluation: Group Project Contributions",
  description: "Confidential peer confirmation of group project contributions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
