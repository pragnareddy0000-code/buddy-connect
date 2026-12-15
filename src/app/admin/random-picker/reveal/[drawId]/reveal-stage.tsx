"use client";

import { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";

interface WinnerReveal {
  id: string;
  selectionOrder: number;
  name: string;
  registrationCode: string;
}

export function RevealStage({
  seriesTitle,
  eligibleCount,
  winners,
}: {
  seriesTitle: string;
  eligibleCount: number;
  winners: WinnerReveal[];
}) {
  const [revealedCount, setRevealedCount] = useState(0);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (!animating || revealedCount >= winners.length) return;
    const timer = setTimeout(() => {
      setRevealedCount((c) => {
        const next = c + 1;
        if (next >= winners.length) setAnimating(false);
        return next;
      });
    }, 900);
    return () => clearTimeout(timer);
  }, [animating, revealedCount, winners.length]);

  return (
    <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-[#132242] via-[#0B162C] to-[#1D4ED8]/40 border border-[#3B82F6]/35 text-center space-y-8 shadow-2xl">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EA580C]/25 border border-[#3B82F6]/40 text-[#FB923C] text-xs font-bold uppercase tracking-widest">
          <Sparkles className="w-3.5 h-3.5" /> Distant-Traveller Random Draw
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#F8FAFF]">
          {seriesTitle}
        </h1>
        <p className="text-sm text-[#F8FAFF]/65">
          Selected from {eligibleCount} eligible verified participants
        </p>
      </div>

      <div className="flex justify-center gap-3">
        {revealedCount < winners.length && (
          <button
            type="button"
            onClick={() => setAnimating(true)}
            className="min-h-[48px] px-7 py-3 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-[#F8FAFF] border border-[#FB923C]/40 font-bold text-xs uppercase tracking-widest cursor-pointer transition-colors"
          >
            {animating ? "Revealing..." : "Start Stage Reveal"}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setAnimating(false);
            setRevealedCount(winners.length);
          }}
          className="min-h-[48px] px-5 py-3 rounded-full bg-[#0B162C] border border-[#3B82F6]/30 hover:border-[#FB923C] text-[#F8FAFF] font-semibold text-xs uppercase tracking-wider cursor-pointer transition-colors"
        >
          Show All Saved Results
        </button>
      </div>

      {/* Projector-safe cards: ONLY Name and Registration Code (No email, PIN, or distance) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-4xl mx-auto">
        {winners.map((w, idx) => {
          const visible = idx < revealedCount;
          return (
            <div
              key={w.id}
              className={`p-6 rounded-2xl border transition-all duration-500 ${
                visible
                  ? "bg-[#132242] border-[#FB923C] scale-100 opacity-100"
                  : "bg-[#0B162C]/60 border-[#3B82F6]/20 scale-95 opacity-40"
              }`}
            >
              <span className="text-xs font-bold uppercase tracking-wider text-[#FB923C] block mb-2">
                Selection #{idx + 1}
              </span>
              {visible ? (
                <>
                  <div className="font-serif text-2xl font-bold text-[#F8FAFF]">
                    {w.name}
                  </div>
                  <div className="font-mono text-sm text-[#FB923C] mt-2">
                    {w.registrationCode}
                  </div>
                </>
              ) : (
                <div className="font-serif text-xl text-[#F8FAFF]/45 py-3">
                  Ready to reveal
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
