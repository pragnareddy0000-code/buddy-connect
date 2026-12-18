"use client";

import { Clock } from "lucide-react";

type CountdownProps = {
  campusName?: string;
};

export function FestivalCountdown({
  campusName = "Sanskrithi School of Engineering",
}: CountdownProps) {
  return (
    <section className="w-full bg-[#132242] border-y border-[#3B82F6]/30 py-6 sm:py-8 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-5 sm:gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center lg:text-left">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EA580C] border border-[#FB923C]/50 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-[#F8FAFF]" />
          </div>
          <div>
            <p className="text-[10px] sm:text-[11px] font-bold tracking-[0.25em] sm:tracking-[0.35em] uppercase text-[#60A5FA]">
              BUDDY CONNECT 2026 SCHEDULE
            </p>
            <p className="font-serif text-lg sm:text-2xl text-[#F8FAFF] font-medium">
              Coming Soon • {campusName}
            </p>
          </div>
        </div>

        <div className="px-6 py-3 rounded-full bg-[#EA580C] border border-[#FB923C]/40 text-[#F8FAFF] font-bold tracking-[0.22em] sm:tracking-[0.28em] text-xs sm:text-sm uppercase text-center shadow-[0_0_20px_rgba(234,88,12,0.2)]">
          Coming Soon
        </div>
      </div>
    </section>
  );
}
