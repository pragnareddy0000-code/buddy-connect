"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-24 bg-[#111111] text-[#FFF9EF]">
      <div className="max-w-md w-full bg-[#1A1512] border border-[#D4A72C]/30 rounded-2xl p-8 text-center shadow-2xl space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#9E1B23]/25 border border-[#9E1B23] flex items-center justify-center text-[#E5BE45] mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <span className="text-xs font-bold tracking-[0.25em] text-[#E5BE45] uppercase block">
          Buddy Connect 2026
        </span>
        <h1 className="font-serif text-3xl font-bold text-[#FFF9EF]">
          Something went wrong
        </h1>
        <p className="text-sm text-[#FFF9EF]/70">
          An unexpected error occurred. You can retry loading this page or return home.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#9E1B23] hover:bg-[#6E1018] text-[#FFF9EF] border border-[#E5BE45]/40 text-xs font-bold uppercase tracking-wider rounded-full cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#111111] border border-[#D4A72C]/30 text-[#FFF9EF] hover:border-[#E5BE45] hover:text-[#E5BE45] text-xs font-semibold uppercase tracking-wider rounded-full transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
