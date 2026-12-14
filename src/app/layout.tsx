import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Buddy Connect 2026 — Meet Peers, Explore Campus & Global Pathways",
  description:
    "Free campus welcome, peer networking, guided tour, international tech expert session, study abroad pathways, and team games.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-slate-950 text-slate-50">
        {children}
      </body>
    </html>
  );
}
