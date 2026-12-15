"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
};

function calculateTimeLeft(targetMs: number): TimeLeft {
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    started: false,
  };
}

type CountdownProps = {
  targetIso: string;
  eventDateLabel: string;
};

export function FestivalCountdown({
  targetIso,
  eventDateLabel,
}: CountdownProps) {
  const targetMs = new Date(targetIso).getTime();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => ({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    started: false,
  }));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => {
      setMounted(true);
      setTimeLeft(calculateTimeLeft(targetMs));
    };
    const init = setTimeout(sync, 0);
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetMs));
    }, 1000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, [targetMs]);

  const blocks = [
    { label: "DAYS", value: timeLeft.days },
    { label: "HOURS", value: timeLeft.hours },
    { label: "MINUTES", value: timeLeft.minutes },
    { label: "SECONDS", value: timeLeft.seconds },
  ];

  return (
    <section className="w-full bg-[#132242] border-y border-[#3B82F6]/30 py-6 sm:py-8 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-5 sm:gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center lg:text-left">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EA580C] border border-[#FB923C]/50 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-[#F8FAFF]" />
          </div>
          <div>
            <p className="text-[10px] sm:text-[11px] font-bold tracking-[0.25em] sm:tracking-[0.35em] uppercase text-[#60A5FA]">
              COUNTDOWN TO BUDDY CONNECT
            </p>
            <p className="font-serif text-lg sm:text-2xl text-[#F8FAFF] font-medium">
              {eventDateLabel}
            </p>
          </div>
        </div>

        {mounted && timeLeft.started ? (
          <div className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-full bg-[#EA580C] border border-[#FB923C]/40 text-[#F8FAFF] font-bold tracking-[0.2em] sm:tracking-[0.25em] text-xs sm:text-sm uppercase text-center">
            Buddy Connect 2026 Is Live!
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:gap-4 w-full max-w-sm sm:max-w-none sm:w-auto">
            {blocks.map((block) => (
              <div
                key={block.label}
                className="flex flex-col items-center bg-[#0B162C] border border-[#3B82F6]/35 rounded-xl px-2 sm:px-4 py-2.5 sm:py-3 min-w-0 sm:min-w-[84px] shadow-[0_0_20px_rgba(59,130,246,0.08)]"
              >
                <span className="font-serif text-2xl sm:text-4xl font-bold text-[#FB923C] leading-none tabular-nums">
                  {mounted ? String(block.value).padStart(2, "0") : "--"}
                </span>
                <span className="text-[8px] sm:text-[9px] font-bold tracking-[0.14em] sm:tracking-[0.25em] text-[#F8FAFF]/70 uppercase mt-1.5">
                  {block.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
