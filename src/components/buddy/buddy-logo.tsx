"use client";

import Link from "next/link";

interface BuddyLogoProps {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export function BuddyLogo({ size = "md", className = "" }: BuddyLogoProps) {
  const titleSize =
    size === "xs"
      ? "text-[13px] sm:text-[15px] tracking-[0.07em] sm:tracking-[0.09em]"
      : size === "sm"
      ? "text-[12px] sm:text-base tracking-[0.06em] sm:tracking-[0.12em]"
      : size === "lg"
      ? "text-2xl sm:text-3xl md:text-4xl tracking-[0.12em] sm:tracking-[0.14em]"
      : "text-lg sm:text-xl md:text-2xl tracking-[0.12em] sm:tracking-[0.14em]";

  const yearSize =
    size === "xs"
      ? "text-[10px] tracking-[0.14em]"
      : size === "sm"
      ? "text-[9px] sm:text-xs tracking-[0.12em] sm:tracking-[0.2em]"
      : "text-[10px] sm:text-xs md:text-sm tracking-[0.2em] sm:tracking-[0.24em]";

  return (
    <Link
      href="/"
      className={`inline-flex items-baseline gap-1.5 sm:gap-2 group whitespace-nowrap shrink-0 ${className}`}
    >
      <span
        className={`font-serif font-bold text-[#F8FAFF] group-hover:text-[#FB923C] transition-colors ${titleSize}`}
      >
        BUDDY CONNECT
      </span>
      <span className={`font-sans font-bold text-[#FB923C] ${yearSize}`}>
        2026
      </span>
    </Link>
  );
}
