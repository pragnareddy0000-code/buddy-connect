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
    <section className="w-full bg-[#1A1512] border-y border-[#D4A72C]/30 py-8 px-6">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4 text-center lg:text-left">
          <div className="w-11 h-11 rounded-full bg-[#9E1B23] border border-[#E5BE45]/40 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-[#E5BE45]" />
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.35em] uppercase text-[#E5BE45]">
              COUNTDOWN TO BUDDY CONNECT
            </p>
            <p className="font-serif text-xl sm:text-2xl text-[#FFF9EF] font-medium">
              {eventDateLabel}
            </p>
          </div>
        </div>

        {mounted && timeLeft.started ? (
          <div className="px-6 py-3 rounded-full bg-[#9E1B23] border border-[#E5BE45]/40 text-[#FFF9EF] font-bold tracking-[0.25em] text-sm uppercase">
            Buddy Connect 2026 Is Live!
          </div>
        ) : (
          <div className="flex items-center gap-3 sm:gap-5">
            {blocks.map((block) => (
              <div
                key={block.label}
                className="flex flex-col items-center bg-[#111111] border border-[#D4A72C]/35 rounded-xl px-4 py-3 min-w-[74px] sm:min-w-[88px] shadow-[0_0_20px_rgba(212,167,44,0.08)]"
              >
                <span className="font-serif text-3xl sm:text-4xl font-bold text-[#E5BE45] leading-none tabular-nums">
                  {mounted ? String(block.value).padStart(2, "0") : "--"}
                </span>
                <span className="text-[9px] font-bold tracking-[0.25em] text-[#FFF9EF]/70 uppercase mt-1.5">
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
