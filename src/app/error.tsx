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
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-24 bg-[#0B162C] text-[#F8FAFF]">
      <div className="max-w-md w-full bg-[#132242] border border-[#3B82F6]/30 rounded-2xl p-8 text-center shadow-2xl space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#EA580C]/25 border border-[#EA580C] flex items-center justify-center text-[#FB923C] mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <span className="text-xs font-bold tracking-[0.25em] text-[#FB923C] uppercase block">
          Buddy Connect 2026
        </span>
        <h1 className="font-serif text-3xl font-bold text-[#F8FAFF]">
          Something went wrong
        </h1>
        <p className="text-sm text-[#F8FAFF]/70">
          An unexpected error occurred. You can retry loading this page or return home.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 text-xs font-bold uppercase tracking-wider rounded-full cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B162C] border border-[#3B82F6]/30 text-[#F8FAFF] hover:border-[#FB923C] hover:text-[#FB923C] text-xs font-semibold uppercase tracking-wider rounded-full transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
