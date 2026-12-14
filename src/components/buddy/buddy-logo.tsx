"use client";

import Link from "next/link";

interface BuddyLogoProps {
  size?: "sm" | "md";
  className?: string;
}

export function BuddyLogo({ size = "md", className = "" }: BuddyLogoProps) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 group ${className}`}
    >
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-cyan-600 text-slate-950 font-black tracking-tight shadow-md ${
          size === "sm" ? "w-8 h-8 text-xs" : "w-10 h-10 text-sm"
        }`}
      >
        BC
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif font-bold tracking-tight text-white group-hover:text-sky-300 transition-colors ${
            size === "sm" ? "text-base" : "text-lg"
          }`}
        >
          Buddy Connect
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-400">
          2026 Program
        </span>
      </span>
    </Link>
  );
}
