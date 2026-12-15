"use client";

import Link from "next/link";

interface BuddyLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BuddyLogo({ size = "md", className = "" }: BuddyLogoProps) {
  const titleSize =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-3xl md:text-4xl"
      : "text-xl md:text-2xl";

  return (
    <Link
      href="/"
      className={`inline-flex items-baseline gap-2 group ${className}`}
    >
      <span
        className={`font-serif font-bold tracking-[0.14em] text-[#FFF9EF] group-hover:text-[#E5BE45] transition-colors ${titleSize}`}
      >
        BUDDY CONNECT
      </span>
      <span className="font-sans font-bold tracking-[0.24em] text-[#E5BE45] text-xs md:text-sm">
        2026
      </span>
    </Link>
  );
}
